// Arabic lab: finding a newer version and putting it in place of this one.
// New versions are a DMG on the repository's Releases page. The app downloads it, checks it is the file GitHub lists and really is Arabic lab,
// swaps itself for the new copy and opens again. If any step can't be done, nothing is changed and the old way is offered: the download page.
import Cocoa
import CryptoKit
import WebKit

let kRepo = "m1mcr/arabic-lab"
let kReleases = "https://github.com/\(kRepo)/releases/latest"
let kLastUpdate = "LastUpdate"

struct Release { let build: Int; let dmg: URL; let sha256: String }

struct UpdateProblem: LocalizedError { let errorDescription: String?; init(_ s: String) { errorDescription = s } }

@MainActor final class Updater: NSObject {
    static var current: Int { Int(Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "0") ?? 0 }
    weak var web: WKWebView?
    private var panel: NSWindow?
    private let bar = NSProgressIndicator()
    private let line = NSTextField(labelWithString: "")
    private var task: URLSessionDownloadTask?
    private var watch: NSKeyValueObservation?
    var busy: Bool { panel != nil }

    // Calls back with the newest release, or nil if it can't tell. A release whose Mac file isn't there yet doesn't count.
    nonisolated static func latest(_ done: @escaping @MainActor (Release?) -> Void) {
        var req = URLRequest(url: URL(string: "https://api.github.com/repos/\(kRepo)/releases/latest")!)
        req.setValue("application/vnd.github+json", forHTTPHeaderField: "Accept")
        req.cachePolicy = .reloadIgnoringLocalCacheData
        req.timeoutInterval = 15
        URLSession.shared.dataTask(with: req) { data, _, _ in
            var got: Release? = nil
            if let data = data, let j = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
               let tag = j["tag_name"] as? String, let n = Int(tag.filter { $0.isNumber }),
               let a = (j["assets"] as? [[String: Any]])?.first(where: { $0["name"] as? String == "Arabic-lab.dmg" }),
               let s = a["browser_download_url"] as? String, let u = URL(string: s), u.scheme == "https", u.host == "github.com" {
                let d = a["digest"] as? String ?? ""
                got = Release(build: n, dmg: u, sha256: d.hasPrefix("sha256:") ? String(d.dropFirst(7)).lowercased() : "")
            }
            let found = got
            DispatchQueue.main.async { done(found) }
        }.resume()
    }

    // Why this copy can't be swapped, or nil if it can. macOS runs a freshly downloaded app from a read-only place until it has been moved.
    static var cannot: String? {
        let app = Bundle.main.bundleURL.path
        if app.contains("/AppTranslocation/") || app.hasPrefix("/Volumes/") { return "Arabic lab is running from where it was downloaded. Drag it into Applications first." }
        if !FileManager.default.isWritableFile(atPath: Bundle.main.bundleURL.deletingLastPathComponent().path) { return "this Mac account can’t change the folder Arabic lab is in." }
        return nil
    }

    func install(_ r: Release) {
        guard !busy else { return }
        if let why = Updater.cannot { return failed(r, UpdateProblem(why)) }
        show("Downloading build \(r.build)…")
        bar.isIndeterminate = false; bar.doubleValue = 0
        let t = URLSession.shared.downloadTask(with: r.dmg) { file, resp, err in
            // The download is removed when this block ends, so move it first.
            var moved: URL? = nil; var wrong: Error? = err
            if let file = file, (resp as? HTTPURLResponse)?.statusCode == 200 {
                let to = FileManager.default.temporaryDirectory.appendingPathComponent("Arabic-lab-\(UUID().uuidString).dmg")
                do { try FileManager.default.moveItem(at: file, to: to); moved = to } catch { wrong = error }
            } else if wrong == nil { wrong = UpdateProblem("the download didn’t work.") }
            let kept = moved, problem = wrong
            DispatchQueue.main.async {
                self.watch = nil; self.task = nil
                if (problem as NSError?)?.code == NSURLErrorCancelled { return self.hide() }
                guard let dmg = kept else { return self.failed(r, problem!) }
                self.show("Checking it…"); self.bar.isIndeterminate = true; self.bar.startAnimation(nil)
                DispatchQueue.global(qos: .userInitiated).async {
                    let got = Result { try Updater.unpack(dmg, r) }
                    try? FileManager.default.removeItem(at: dmg)
                    DispatchQueue.main.async {
                        switch got {
                        case .failure(let e): self.failed(r, e)
                        case .success(let new): self.swap(new, r)
                        }
                    }
                }
            }
        }
        watch = t.progress.observe(\.fractionCompleted) { p, _ in let f = p.fractionCompleted; DispatchQueue.main.async { self.bar.doubleValue = f * 100 } }
        task = t; t.resume()
    }

    @discardableResult nonisolated private static func run(_ tool: String, _ args: [String]) throws -> Int32 {
        let p = Process(); p.executableURL = URL(fileURLWithPath: tool); p.arguments = args
        p.standardOutput = FileHandle.nullDevice; p.standardError = FileHandle.nullDevice
        try p.run(); p.waitUntilExit(); return p.terminationStatus
    }

    // Checks the DMG and copies the app out of it, next to the one in use. Returns the copy.
    nonisolated private static func unpack(_ dmg: URL, _ r: Release) throws -> URL {
        let sum = SHA256.hash(data: try Data(contentsOf: dmg, options: .mappedIfSafe)).map { String(format: "%02x", $0) }.joined()
        guard !r.sha256.isEmpty, sum == r.sha256 else { throw UpdateProblem("the downloaded file isn’t the one GitHub lists.") }
        let fm = FileManager.default
        let mount = fm.temporaryDirectory.appendingPathComponent("Arabic-lab-\(UUID().uuidString)", isDirectory: true)
        try fm.createDirectory(at: mount, withIntermediateDirectories: true)
        guard try run("/usr/bin/hdiutil", ["attach", dmg.path, "-readonly", "-nobrowse", "-noautoopen", "-mountpoint", mount.path]) == 0 else { throw UpdateProblem("the download couldn’t be opened.") }
        defer { _ = try? run("/usr/bin/hdiutil", ["detach", mount.path, "-force"]); try? fm.removeItem(at: mount) }
        let from = mount.appendingPathComponent("Arabic lab.app", isDirectory: true)
        // Read the file itself: Bundle would remember an older answer.
        let info = NSDictionary(contentsOf: from.appendingPathComponent("Contents/Info.plist"))
        guard info?["CFBundleIdentifier"] as? String == Bundle.main.bundleIdentifier, info?["CFBundleVersion"] as? String == String(r.build) else { throw UpdateProblem("the download isn’t the version it should be.") }
        let room = try fm.url(for: .itemReplacementDirectory, in: .userDomainMask, appropriateFor: Bundle.main.bundleURL, create: true)
        let new = room.appendingPathComponent("Arabic lab.app", isDirectory: true)
        guard try run("/usr/bin/ditto", [from.path, new.path]) == 0, try run("/usr/bin/codesign", ["--verify", "--deep", "--strict", new.path]) == 0 else {
            try? fm.removeItem(at: room); throw UpdateProblem("the new version didn’t copy properly.")
        }
        return new
    }

    // The page keeps a copy of the progress first, and finishes saving.
    private func swap(_ new: URL, _ r: Release) {
        show("Saving your progress…")
        var went = false
        let go = {
            guard !went else { return }; went = true
            let app = Bundle.main.bundleURL
            do { _ = try FileManager.default.replaceItemAt(app, withItemAt: new, backupItemName: nil, options: .usingNewMetadataOnly) }
            catch { return self.failed(r, error) }
            try? FileManager.default.removeItem(at: new.deletingLastPathComponent())
            self.keep("build \(Updater.current) to \(r.build), put in place")
            // Opens the new copy once this one has closed.
            let p = Process(); p.executableURL = URL(fileURLWithPath: "/bin/sh")
            p.arguments = ["-c", "n=0; while kill -0 \"$1\" 2>/dev/null && [ $n -lt 150 ]; do sleep 0.2; n=$((n+1)); done; sleep 0.3; /usr/bin/open \"$0\"", app.path, String(ProcessInfo.processInfo.processIdentifier)]
            try? p.run()
            NSApp.terminate(nil)
        }
        guard let web = web else { return go() }
        web.callAsyncJavaScript("return window.AL && AL.backups ? await AL.backups.ready() : true", arguments: [:], in: nil, in: .page) { _ in go() }
        DispatchQueue.main.asyncAfter(deadline: .now() + 9) { go() }
    }

    private func keep(_ s: String) { UserDefaults.standard.set("\(s), \(ISO8601DateFormatter().string(from: Date()))", forKey: kLastUpdate) }

    private func failed(_ r: Release, _ e: Error) {
        hide()
        let n = e as NSError
        keep("build \(Updater.current) to \(r.build) failed: \(e.localizedDescription) (\(n.domain) \(n.code))")
        let al = NSAlert(); al.messageText = "The update couldn’t be put in place"
        al.informativeText = "Nothing was changed, and your progress is safe. The reason: \(e.localizedDescription)\n\nYou can do it by hand: download it, open the DMG and drag the app into Applications, replacing this one."
        al.addButton(withTitle: "Download"); al.addButton(withTitle: "Later")
        if al.runModal() == .alertFirstButtonReturn { NSWorkspace.shared.open(r.dmg) }
    }

    private func show(_ text: String) {
        line.stringValue = text
        guard panel == nil else { return }
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 360, height: 112), styleMask: [.titled], backing: .buffered, defer: false)
        w.title = "Updating Arabic lab"; w.isReleasedWhenClosed = false
        let cancel = NSButton(title: "Cancel", target: self, action: #selector(stop))
        bar.style = .bar; bar.minValue = 0; bar.maxValue = 100
        line.frame = NSRect(x: 20, y: 78, width: 320, height: 18)
        bar.frame = NSRect(x: 20, y: 50, width: 320, height: 20)
        cancel.frame = NSRect(x: 252, y: 10, width: 94, height: 32)
        [line, bar, cancel].forEach { w.contentView!.addSubview($0) }
        w.center(); w.makeKeyAndOrderFront(nil); panel = w
    }
    private func hide() { bar.stopAnimation(nil); panel?.close(); panel = nil }
    // Only the download can be stopped: after that it takes a moment and is all or nothing.
    @objc private func stop() { task?.cancel() }
}

// What the page may ask about the app itself: claude.use('app').
final class AppBridge: NSObject, WKScriptMessageHandlerWithReply {
    var checkUpdates: () -> Void = {}
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        switch (message.body as? [String: Any])?["op"] as? String {
        case "info":
            let v = ProcessInfo.processInfo.operatingSystemVersion
            replyHandler(["build": Updater.current, "system": "macOS \(v.majorVersion).\(v.minorVersion).\(v.patchVersion)", "update": UserDefaults.standard.string(forKey: kLastUpdate) ?? ""] as [String: Any], nil)
        case "updates": replyHandler(true, nil); checkUpdates()
        default: replyHandler(nil, "unknown op")
        }
    }
}
