// Arabic lab — native helpers for the Mac app (main.swift).
// AI (Claude with a saved key, or Apple's on-device model), Arabic speech recognition and speech, and the window.claude shim
// that lets the web app use them exactly as it uses claude.ai's capabilities.
import Foundation
import WebKit
import Security
import Speech
import AVFoundation
import UserNotifications
#if canImport(FoundationModels)
import FoundationModels
#endif

let kService = "ArabicLab.anthropic"

enum Keychain {
    static func get() -> String? {
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: kService,
                                kSecReturnData as String: true, kSecMatchLimit as String: kSecMatchLimitOne]
        var out: AnyObject?
        guard SecItemCopyMatching(q as CFDictionary, &out) == errSecSuccess, let d = out as? Data else { return nil }
        return String(data: d, encoding: .utf8)
    }
    static func set(_ v: String) {
        delete()
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: kService,
                                kSecValueData as String: Data(v.utf8)]
        SecItemAdd(q as CFDictionary, nil)
    }
    static func delete() {
        SecItemDelete([kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: kService] as CFDictionary)
    }
}

let kPreferOnDevice = "PreferOnDeviceAI"

// Apple's on-device language model (Foundation Models framework). Free, private and offline, but small:
// about 4,000 tokens per request, so long jobs (writing whole cases) may not fit.
enum OnDevice {
    // nil when usable, otherwise a short reason for the AI menu.
    static var problem: String? {
        #if canImport(FoundationModels)
        if #available(macOS 26.0, iOS 26.0, *) {
            switch SystemLanguageModel.default.availability {
            case .available: return nil
            case .unavailable(.appleIntelligenceNotEnabled): return "turn on Apple Intelligence in Settings"
            case .unavailable(.modelNotReady): return "the model is still downloading"
            case .unavailable(.deviceNotEligible): return "this device doesn’t support Apple Intelligence"
            default: return "not available"
            }
        }
        return "needs macOS 26 or later"
        #else
        return "this app was built without Apple’s on-device AI (update the Command Line Tools and rebuild)"
        #endif
    }
    static var available: Bool { problem == nil }

    static func respond(_ prompt: String, maxTokens: Int, done: @escaping (String?, String?) -> Void) {
        #if canImport(FoundationModels)
        if #available(macOS 26.0, iOS 26.0, *) {
            Task { @MainActor in
                do {
                    let session = LanguageModelSession(instructions: "Follow the user's instructions exactly and stay in any role you are given. When asked for JSON, reply with one valid JSON object and nothing else. Use British English for any English. When writing Arabic, write it correctly and fully vowelled unless told otherwise.")
                    let opts = GenerationOptions(temperature: 0.8, maximumResponseTokens: maxTokens < 4000 ? maxTokens : nil)
                    let r = try await session.respond(to: prompt, options: opts)
                    done(r.content, nil)
                } catch {
                    let d = String(describing: error)
                    if d.contains("ontextWindow") || d.contains("ontextSize") {
                        done(nil, "Too long for Apple’s on-device AI. This part needs an Anthropic API key (AI menu).")
                    } else if d.contains("uardrail") || d.contains("efusal") {
                        done(nil, "Apple’s on-device AI declined this request. Try rewording it.")
                    } else if d.contains("ateLimit") || d.contains("oncurrent") {
                        done(nil, "rate_limited")
                    } else {
                        done(nil, "On-device AI error: \(error.localizedDescription)")
                    }
                }
            }
            return
        }
        #endif
        done(nil, "not_granted")
    }
}

// Bridges window.claude.use('sample') in the page (the Talk partner) to Claude (with a saved key) or Apple's on-device model.
final class AIBridge: NSObject, WKScriptMessageHandlerWithReply {
    // Which model answers: "claude", "apple" or nil (offline engine only).
    static var provider: String? {
        let hasKey = Keychain.get() != nil
        if UserDefaults.standard.bool(forKey: kPreferOnDevice) && OnDevice.available { return "apple" }
        if hasKey { return "claude" }
        return OnDevice.available ? "apple" : nil
    }

    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard let body = message.body as? [String: Any], let op = body["op"] as? String else { return replyHandler(nil, "bad request") }
        if op == "ok" { return replyHandler(AIBridge.provider ?? false, nil) }
        guard op == "msg", let prompt = body["prompt"] as? String else { return replyHandler(nil, "bad request") }
        let maxTokens = (body["maxTokens"] as? Int) ?? 4000
        let provider = AIBridge.provider
        // A photo for Claude to read (js/photo.js). Apple's on-device model takes words only.
        let images = (body["images"] as? [String]) ?? []
        if provider == "apple" && !images.isEmpty { return replyHandler(nil, "no_images") }
        if provider == "apple" { return OnDevice.respond(prompt, maxTokens: maxTokens) { t, e in replyHandler(t, e) } }
        guard provider == "claude", let key = Keychain.get() else { return replyHandler(nil, "not_granted") }
        var req = URLRequest(url: URL(string: "https://api.anthropic.com/v1/messages")!)
        req.httpMethod = "POST"
        req.timeoutInterval = 180
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue(key, forHTTPHeaderField: "x-api-key")
        req.setValue("2026-10-21", forHTTPHeaderField: "anthropic-version")
        req.setValue("server-side-fallback-2026-07-01", forHTTPHeaderField: "anthropic-beta")
        var content: Any = prompt
        if !images.isEmpty {
            content = images.map { ["type": "image", "source": ["type": "base64", "media_type": "image/jpeg", "data": $0]] as [String: Any] } + [["type": "text", "text": prompt]]
        }
        let payload: [String: Any] = [
            "model": "claude-opus-5-5",
            "max_tokens": max(1024, maxTokens + 2000),
            "output_config": ["effort": "low"],   // fast, natural replies for live role-play
            "fallbacks": "default",               // re-run on a fallback model if a safety classifier declines
            "messages": [["role": "user", "content": content]]
        ]
        req.httpBody = try? JSONSerialization.data(withJSONObject: payload)
        URLSession.shared.dataTask(with: req) { data, resp, err in
            DispatchQueue.main.async {
                if let err = err { return replyHandler(nil, "Network error: \(err.localizedDescription)") }
                let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
                guard let data = data, let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                    return replyHandler(nil, "Empty reply (HTTP \(code))")
                }
                if code != 200 {
                    let msg = ((json["error"] as? [String: Any])?["message"] as? String) ?? "HTTP \(code)"
                    return replyHandler(nil, code == 429 ? "rate_limited" : code == 401 ? "not_granted" : msg)
                }
                if (json["stop_reason"] as? String) == "refusal" { return replyHandler(nil, "The request was declined.") }
                let text = ((json["content"] as? [[String: Any]]) ?? [])
                    .filter { ($0["type"] as? String) == "text" }.compactMap { $0["text"] as? String }.joined()
                replyHandler(text, nil)
            }
        }.resume()
    }
}



// The page asks window.claude.use(name) for: sample (Talk), dictation (speaking), tts (Arabic voice), db + user (progress sync
// through a folder the user picks, such as iCloud Drive). Each returns the same shape claude.ai's capability does.
let shim = """
(function(){
  const H = window.webkit.messageHandlers;
  const wrapErr = e => { const s = String(e && e.message || e); const er = new Error(s); if (s.includes('not_granted')) er.code = 'not_granted'; if (s.includes('rate_limited')) er.code = 'rate_limited'; return er; };
  const toBase64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = no; r.readAsDataURL(blob); });
  const sample = async (prompt, opts = {}) => { try { const images = await Promise.all((opts.images || []).map(toBase64)), t = await H.ai.postMessage({ op: 'msg', prompt: String(prompt), maxTokens: opts.maxTokens || 2000, images }); return { text: t }; } catch (e) { throw wrapErr(e); } };
  const L = { p: [], f: [], s: [] };
  window.__alSpeech = d => { if (d.text != null) (d.final ? L.f : L.p).forEach(cb => cb({ text: d.text })); if (d.ended) L.s.forEach(cb => cb({ state: 'idle' })); if (d.started) L.s.forEach(cb => cb({ state: 'listening' })); if (d.voice && d.n === V.n) V.s.forEach(cb => cb({ state: d.voice })); };
  const dictation = { start: async () => { const r = await H.speech.postMessage({ op: 'start' }); if (r !== true) { const e = new Error(r || 'failed'); e.code = 'not_granted'; throw e; } window.__alSpeech({ started: true }); },
    stop: async () => { await H.speech.postMessage({ op: 'stop' }); }, replay: (o = {}) => H.speech.postMessage({ op: 'replay', from: o.from || 0, over: !!o.over }),
    record: async () => { const r = await H.speech.postMessage({ op: 'record' }); if (r !== true) { const e = new Error(r || 'failed'); e.code = 'not_granted'; throw e; } }, take: async () => { const r = await H.speech.postMessage({ op: 'take' }); return r ? new Blob([Uint8Array.from(atob(r.data), c => c.charCodeAt(0))], { type: r.type }) : null; }, onPartial: cb => L.p.push(cb), onFinal: cb => L.f.push(cb), onState: cb => L.s.push(cb) };
  // speak() answers once the voice has been asked to start. onState says when it is heard ('speaking') and when it has ended ('idle'); n leaves out word of an earlier line.
  const V = { n: 0, s: [] };
  const tts = { speak: async (text, o = {}) => { await H.speech.postMessage({ op: 'say', text: String(text), rate: o.rate || 1, voice: o.voice || '', lang: o.language || 'ar', n: ++V.n }); },
    stop: () => { V.n++; return H.speech.postMessage({ op: 'hush' }); }, onState: cb => V.s.push(cb), voices: () => H.speech.postMessage({ op: 'voices' }) };
  const db = { doc: () => ({ get: async () => { const t = await H.sync.postMessage({ op: 'read' }); if (!t) return { exists: false, data: () => null }; const d = JSON.parse(t); return { exists: !!d, data: () => d }; },
    set: async (o) => { const ok = await H.sync.postMessage({ op: 'write', text: JSON.stringify(o) }); if (!ok) throw new Error('write failed'); } }) };
  const downloads = { save: async ({ filename, data }) => {
    const base64 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(data); });
    return H.sync.postMessage({ op: 'saveFile', name: filename, base64 }); } };
  // Where progress is saved: the cloud drives on this Mac, or a folder the person picks.
  const saving = { places: () => H.sync.postMessage({ op: 'places' }), use: id => H.sync.postMessage({ op: 'use', id }), choose: () => H.sync.postMessage({ op: 'choose' }), off: () => H.sync.postMessage({ op: 'off' }) };
  // One study reminder a day (js/habit.js): the page works out the next few, and they replace the last ones set.
  const reminders = { ask: () => H.remind.postMessage({ op: 'ask' }), set: list => H.remind.postMessage({ op: 'set', list }) };
  // Looking up Arabic selected in other apps (Anywhere.swift), and reading the Arabic in a photo (Photo.swift).
  const anywhere = { info: () => H.anywhere.postMessage({ op: 'info' }), show: text => H.anywhere.postMessage({ op: 'show', text }), keys: () => H.anywhere.postMessage({ op: 'keys' }) };
  const photo = { read: base64 => H.photo.postMessage({ op: 'read', base64 }) };
  // Daily copies of the progress (Backups.swift), and the app itself: { build, system, update } and looking for a new version (Update.swift).
  const backups = { list: () => H.backups.postMessage({ op: 'list' }), read: name => H.backups.postMessage({ op: 'read', name }), write: (name, text) => H.backups.postMessage({ op: 'write', name, text }), remove: name => H.backups.postMessage({ op: 'remove', name }) };
  const app = { info: () => H.app.postMessage({ op: 'info' }), updates: () => H.app.postMessage({ op: 'updates' }) };
  // The review sheet file someone loaded: read it, and write the app's answers back into it.
  const toBytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
  const files = {
    open: async () => { const r = await H.sync.postMessage({ op: 'reviewOpen' }); return r ? { name: r.name, data: toBytes(r.base64) } : null; },
    link: () => H.sync.postMessage({ op: 'reviewLink' }), name: () => H.sync.postMessage({ op: 'reviewName' }),
    read: async () => { const b = await H.sync.postMessage({ op: 'reviewRead' }); return b ? toBytes(b) : null; },
    write: async (data) => { const base64 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(new Blob([data])); });
      return H.sync.postMessage({ op: 'reviewWrite', base64 }); } };
  window.claude = { native: true, use: async (cap) => {
    try {
      if (cap === 'sample') { const p = await H.ai.postMessage({ op: 'ok' }); return p ? sample : null; }
      if (cap === 'dictation') return dictation;
      if (cap === 'tts') return tts;
      if (cap === 'downloads') return downloads;
      if (cap === 'files') return files;
      if (cap === 'saving') return saving;
      if (cap === 'reminders') return reminders;
      if (cap === 'anywhere') return anywhere;
      if (cap === 'backups') return backups;
      if (cap === 'app') return app;
      if (cap === 'photo') return await H.photo.postMessage({ op: 'ok' }) ? photo : null;
      if (cap === 'db' || cap === 'user') { const st = await H.sync.postMessage({ op: 'status' }); if (!st) return null; return cap === 'db' ? db : { id: async () => 'mac' }; }
    } catch (_) {}
    return null; } };
})();
"""

// The study reminder. macOS keeps the ones set here and shows them at their time, also when the app is closed.
final class ReminderBridge: NSObject, WKScriptMessageHandlerWithReply {
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard let body = message.body as? [String: Any], let op = body["op"] as? String else { return replyHandler(nil, "bad request") }
        let center = UNUserNotificationCenter.current()
        if op == "ask" {
            // Only the first time shows macOS's own question. After that this answers with what was chosen.
            center.requestAuthorization(options: [.alert, .sound]) { ok, _ in DispatchQueue.main.async { replyHandler(ok, nil) } }
            return
        }
        guard op == "set", let list = body["list"] as? [[String: Any]] else { return replyHandler(nil, "unknown op") }
        center.removeAllPendingNotificationRequests()
        center.removeAllDeliveredNotifications()
        let group = DispatchGroup(), lock = NSLock()
        var ok = true
        for (i, r) in list.enumerated() {
            guard let at = r["at"] as? Double else { continue }
            let c = UNMutableNotificationContent()
            c.title = r["title"] as? String ?? "Arabic lab"; c.body = r["body"] as? String ?? ""; c.sound = .default
            let when = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: Date(timeIntervalSince1970: at / 1000))
            group.enter()
            center.add(UNNotificationRequest(identifier: "study-\(i)", content: c, trigger: UNCalendarNotificationTrigger(dateMatching: when, repeats: false))) { e in
                if e != nil { lock.lock(); ok = false; lock.unlock() }
                group.leave()
            }
        }
        group.notify(queue: .main) { replyHandler(ok, nil) }
    }
}

// Arabic speech recognition (speaking practice and Talk) and Arabic text-to-speech.
final class SpeechBridge: NSObject, WKScriptMessageHandlerWithReply, AVSpeechSynthesizerDelegate {
    weak var web: WKWebView?
    private let engine = AVAudioEngine()
    private var req: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?
    private let rec = SFSpeechRecognizer(locale: Locale(identifier: "ar-SA")) ?? SFSpeechRecognizer(locale: Locale(identifier: "ar"))
    private let synth = AVSpeechSynthesizer()
    // The line being said and its number, so the page hears when that one starts and ends, and nothing about an earlier one.
    private var saying: AVSpeechUtterance?
    private var sayingN = 0
    private var round = 0   // so a late answer from an earlier try doesn't stop the one after it
    // The last attempt, kept so the learner can hear themselves. One temporary file, replaced each time.
    private let take = FileManager.default.temporaryDirectory.appendingPathComponent("arabic-lab-take.caf")
    private var takeFile: AVAudioFile?
    private let takeLock = NSLock()   // written on the audio thread, closed on the main one
    private var player: AVAudioPlayer?

    private func send(_ d: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: d), let s = String(data: data, encoding: .utf8) else { return }
        DispatchQueue.main.async { self.web?.evaluateJavaScript("window.__alSpeech && window.__alSpeech(\(s))", completionHandler: nil) }
    }
    private func voice(_ u: AVSpeechUtterance, _ state: String) {
        DispatchQueue.main.async {
            guard u === self.saying else { return }
            if state == "idle" { self.saying = nil }
            self.send(["voice": state, "n": self.sayingN])
        }
    }
    func speechSynthesizer(_ s: AVSpeechSynthesizer, didStart u: AVSpeechUtterance) { voice(u, "speaking") }
    func speechSynthesizer(_ s: AVSpeechSynthesizer, didFinish u: AVSpeechUtterance) { voice(u, "idle") }
    func speechSynthesizer(_ s: AVSpeechSynthesizer, didCancel u: AVSpeechUtterance) { voice(u, "idle") }

    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard let body = message.body as? [String: Any], let op = body["op"] as? String else { return replyHandler(nil, "bad request") }
        // The Arabic voices on this Mac, with any that another app has added (such as Fasih), for the choice in Settings.
        if op == "voices" {
            let all = AVSpeechSynthesisVoice.speechVoices().filter { $0.language.hasPrefix("ar") }
            let list: [[String: Any]] = all.map { ["id": $0.identifier, "name": $0.name, "lang": $0.language, "better": $0.quality != .default] }
            return replyHandler(list, nil)
        }
        if op == "say" {
            let u = AVSpeechUtterance(string: body["text"] as? String ?? "")
            let wanted = body["voice"] as? String ?? ""
            let english = body["lang"] as? String == "en"
            u.voice = english ? AVSpeechSynthesisVoice(language: "en-GB") : (wanted.isEmpty ? nil : AVSpeechSynthesisVoice(identifier: wanted)) ?? AVSpeechSynthesisVoice.speechVoices().first { $0.language.hasPrefix("ar") && $0.quality != .default } ?? AVSpeechSynthesisVoice(language: "ar-SA")
            u.rate = Float(min(1.5, max(0.5, (body["rate"] as? Double) ?? 1))) * AVSpeechUtteranceDefaultSpeechRate
            synth.delegate = self
            synth.stopSpeaking(at: .immediate)
            saying = u; sayingN = body["n"] as? Int ?? 0
            synth.speak(u)
            return replyHandler(true, nil)
        }
        if op == "hush" { synth.stopSpeaking(at: .immediate); return replyHandler(true, nil) }
        if op == "replay" {
            // over: played under the computer voice, so both are heard together (Shadowing).
            if !(body["over"] as? Bool ?? false) { synth.stopSpeaking(at: .immediate) }
            player = try? AVAudioPlayer(contentsOf: take)
            if let p = player, let from = body["from"] as? Double, from > 0 { p.currentTime = min(from, p.duration) }
            return replyHandler(player?.play() ?? false, nil)
        }
        // The last recording as a small file, for the monthly level check, which keeps one each month (js/level-run.js).
        if op == "take" {
            let small = FileManager.default.temporaryDirectory.appendingPathComponent("arabic-lab-take.m4a")
            try? FileManager.default.removeItem(at: small)
            guard let export = AVAssetExportSession(asset: AVURLAsset(url: take), presetName: AVAssetExportPresetAppleM4A) else { return replyHandler(false, nil) }
            export.outputURL = small; export.outputFileType = .m4a
            export.exportAsynchronously {
                let data = try? Data(contentsOf: small)
                try? FileManager.default.removeItem(at: small)
                DispatchQueue.main.async {
                    if let d = data, !d.isEmpty { replyHandler(["type": "audio/mp4", "data": d.base64EncodedString()], nil) } else { replyHandler(false, nil) }
                }
            }
            return
        }
        if op == "stop" { finishAudio(); return replyHandler(true, nil) }
        // Records without recognising anything, while the page plays something to speak along with.
        if op == "record" {
            AVCaptureDevice.requestAccess(for: .audio) { ok in
                DispatchQueue.main.async {
                    guard ok else { return replyHandler("Allow microphone access for Arabic lab in System Settings › Privacy & Security.", nil) }
                    do { self.cleanup(); try self.openMic(nil); replyHandler(true, nil) } catch { self.cleanup(); replyHandler("The microphone isn’t available.", nil) }
                }
            }
            return
        }
        guard op == "start" else { return replyHandler(nil, "unknown op") }
        SFSpeechRecognizer.requestAuthorization { st in
            DispatchQueue.main.async {
                guard st == .authorized else { return replyHandler("Allow speech recognition for Arabic lab in System Settings › Privacy & Security.", nil) }
                AVCaptureDevice.requestAccess(for: .audio) { ok in
                    DispatchQueue.main.async {
                        guard ok else { return replyHandler("Allow microphone access for Arabic lab in System Settings › Privacy & Security.", nil) }
                        do { try self.begin(); replyHandler(true, nil) } catch { replyHandler("Arabic speech recognition isn’t available on this Mac.", nil) }
                    }
                }
            }
        }
    }
    private func begin() throws {
        cleanup()
        guard let rec = rec, rec.isAvailable else { throw NSError(domain: "speech", code: 1) }
        let r = SFSpeechAudioBufferRecognitionRequest()
        r.shouldReportPartialResults = true
        if rec.supportsOnDeviceRecognition { r.requiresOnDeviceRecognition = true }
        req = r
        let me = round
        try openMic(r)
        task = rec.recognitionTask(with: r) { [weak self] res, err in
            DispatchQueue.main.async {
                guard let self = self, me == self.round else { return }
                if let res = res { self.send(["text": res.bestTranscription.formattedString, "final": res.isFinal]) }
                if err != nil || (res?.isFinal ?? false) { self.cleanup(); self.send(["ended": true]) }
            }
        }
    }
    private func openMic(_ r: SFSpeechAudioBufferRecognitionRequest?) throws {
        let input = engine.inputNode
        let format = input.outputFormat(forBus: 0)
        synth.stopSpeaking(at: .immediate); player?.stop()
        try? FileManager.default.removeItem(at: take)
        takeFile = try? AVAudioFile(forWriting: take, settings: format.settings)
        input.installTap(onBus: 0, bufferSize: 1024, format: format) { [weak self] b, _ in
            r?.append(b)
            guard let self = self else { return }
            self.takeLock.lock(); try? self.takeFile?.write(from: b); self.takeLock.unlock()
        }
        engine.prepare()
        try engine.start()
    }
    private func finishAudio() {
        if engine.isRunning { engine.stop(); engine.inputNode.removeTap(onBus: 0) }
        takeLock.lock(); takeFile = nil; takeLock.unlock()   // closes the file, so it can be played
        req?.endAudio()
    }
    private func cleanup() { round += 1; finishAudio(); task?.cancel(); task = nil; req = nil }
}
