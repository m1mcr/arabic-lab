// Arabic lab — native macOS shell around the web app.
// Works offline. The Talk partner runs on Claude when an Anthropic API key is saved (macOS Keychain), or on Apple's
// on-device model (Apple Intelligence, macOS 26+) with no key. Speaking practice uses macOS Arabic speech recognition.
import Cocoa
import WebKit
import Security
import UniformTypeIdentifiers

// Progress sync: one JSON file in a folder the user picks (iCloud Drive, Google Drive, Dropbox…).
// The page (E.initSync in js/engine.js) reads it when the app opens or comes to the front, merges, and writes it back after changes.
let kSyncFolder = "SyncFolder"
let kSyncFile = "Arabic lab progress.json"
let kReviewFile = "ReviewFile"
final class SyncBridge: NSObject, WKScriptMessageHandlerWithReply {
    // The last review sheet chosen; it is linked (kept for writing back) once the page has read it.
    var picked: URL?
    var review: URL? { UserDefaults.standard.string(forKey: kReviewFile).map { URL(fileURLWithPath: $0) } }
    var folder: URL? {
        guard let p = UserDefaults.standard.string(forKey: kSyncFolder) else { return nil }
        return URL(fileURLWithPath: p, isDirectory: true)
    }
    var file: URL? { folder?.appendingPathComponent(kSyncFile) }
    func mtime(_ u: URL) -> Double {
        ((try? FileManager.default.attributesOfItem(atPath: u.path)[.modificationDate]) as? Date)?.timeIntervalSince1970 ?? 0
    }
    func choose(_ done: (String?) -> Void) {
        let fm = FileManager.default
        let panel = NSOpenPanel()
        panel.canChooseDirectories = true; panel.canChooseFiles = false; panel.canCreateDirectories = true
        panel.prompt = "Sync Here"
        panel.message = "Choose a folder that iCloud Drive, Google Drive or Dropbox keeps in sync. Choose the same folder on your other Macs."
        let icloud = fm.homeDirectoryForCurrentUser.appendingPathComponent("Library/Mobile Documents/com~apple~CloudDocs")
        if fm.fileExists(atPath: icloud.path) {
            let mine = icloud.appendingPathComponent("Arabic lab")
            try? fm.createDirectory(at: mine, withIntermediateDirectories: true)
            panel.directoryURL = mine
        }
        if panel.runModal() == .OK, let u = panel.url { UserDefaults.standard.set(u.path, forKey: kSyncFolder); done(u.path) } else { done(nil) }
    }
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard let body = message.body as? [String: Any], let op = body["op"] as? String else { return replyHandler(nil, "bad request") }
        let fm = FileManager.default
        switch op {
        case "status":
            replyHandler(folder?.path, nil)
        case "choose":
            choose { replyHandler($0, nil) }
        case "off":
            UserDefaults.standard.removeObject(forKey: kSyncFolder); replyHandler(true, nil)
        case "read":
            guard let f = file, let dir = folder else { return replyHandler(nil, nil) }
            if !fm.fileExists(atPath: f.path) {
                // iCloud may have offloaded the file, leaving a ".name.icloud" placeholder: ask for it back.
                let ph = dir.appendingPathComponent("." + kSyncFile + ".icloud")
                if fm.fileExists(atPath: ph.path) {
                    try? fm.startDownloadingUbiquitousItem(at: f)
                    return replyHandler(nil, nil)
                }
                return replyHandler(nil, nil)
            }
            DispatchQueue.global(qos: .userInitiated).async {
                var text: String? = nil; var err: NSError? = nil
                NSFileCoordinator().coordinate(readingItemAt: f, options: [], error: &err) { u in text = try? String(contentsOf: u, encoding: .utf8) }
                let m = self.mtime(f)
                _ = m; DispatchQueue.main.async { replyHandler(text, nil) }
            }
        case "write":
            guard let f = file, let text = body["text"] as? String else { return replyHandler(nil, nil) }
            DispatchQueue.global(qos: .utility).async {
                var ok = false; var err: NSError? = nil
                NSFileCoordinator().coordinate(writingItemAt: f, options: .forReplacing, error: &err) { u in
                    ok = (try? text.write(to: u, atomically: true, encoding: .utf8)) != nil
                }
                let m = self.mtime(f)
                _ = m; DispatchQueue.main.async { replyHandler(ok, nil) }
            }
        case "reveal":
            if let f = file, fm.fileExists(atPath: f.path) { NSWorkspace.shared.activateFileViewerSelecting([f]) }
            else if let d = folder { NSWorkspace.shared.open(d) }
            replyHandler(true, nil)
        case "saveAs":
            let panel = NSSavePanel()
            panel.nameFieldStringValue = (body["name"] as? String) ?? kSyncFile
            panel.allowedContentTypes = [.json]
            if panel.runModal() == .OK, let u = panel.url, let text = body["text"] as? String {
                replyHandler((try? text.write(to: u, atomically: true, encoding: .utf8)) != nil, nil)
            } else { replyHandler(false, nil) }
        case "saveFile":
            // A file made by the page (the review sheet), sent as base64.
            guard let b64 = body["base64"] as? String, let data = Data(base64Encoded: b64), let name = body["name"] as? String else { return replyHandler(nil, "bad request") }
            let panel = NSSavePanel()
            panel.nameFieldStringValue = name
            if let t = UTType(filenameExtension: (name as NSString).pathExtension) { panel.allowedContentTypes = [t] }
            panel.directoryURL = fm.urls(for: .downloadsDirectory, in: .userDomainMask).first
            guard panel.runModal() == .OK, let u = panel.url else { return replyHandler(false, nil) }
            do { try data.write(to: u, options: .atomic); replyHandler(true, nil) } catch { replyHandler(nil, "write failed") }
        case "reviewOpen":
            let panel = NSOpenPanel()
            panel.canChooseFiles = true; panel.canChooseDirectories = false
            panel.allowedContentTypes = ["pdf", "xlsx"].compactMap { UTType(filenameExtension: $0) }
            panel.directoryURL = review?.deletingLastPathComponent() ?? fm.urls(for: .downloadsDirectory, in: .userDomainMask).first
            guard panel.runModal() == .OK, let u = panel.url else { return replyHandler(nil, nil) }
            guard let data = try? Data(contentsOf: u) else { return replyHandler(nil, "read failed") }
            picked = u
            replyHandler(["name": u.lastPathComponent, "base64": data.base64EncodedString()], nil)
        case "reviewLink":
            if let u = picked { UserDefaults.standard.set(u.path, forKey: kReviewFile) }
            replyHandler(picked != nil, nil)
        case "reviewName":
            guard let u = review, fm.fileExists(atPath: u.path) else { return replyHandler(nil, nil) }
            replyHandler(u.lastPathComponent, nil)
        case "reviewRead":
            replyHandler(review.flatMap { try? Data(contentsOf: $0) }?.base64EncodedString(), nil)
        case "reviewWrite":
            // Only ever replaces the linked file, never makes a new one.
            guard let u = review, fm.fileExists(atPath: u.path), let b64 = body["base64"] as? String, let data = Data(base64Encoded: b64) else { return replyHandler(false, nil) }
            replyHandler((try? data.write(to: u, options: .atomic)) != nil, nil)
        case "open":
            let panel = NSOpenPanel()
            panel.allowedContentTypes = [.json]; panel.canChooseFiles = true; panel.canChooseDirectories = false
            if panel.runModal() == .OK, let u = panel.url { replyHandler(try? String(contentsOf: u, encoding: .utf8), nil) }
            else { replyHandler(nil, nil) }
        default:
            replyHandler(nil, "unknown op")
        }
    }
}

// Updates: new versions are built by GitHub Actions and published as a DMG on the repository's Releases page.
let kRepo = "m1mcr/arabic-lab"
let kDmgURL = "https://github.com/\(kRepo)/releases/latest/download/Arabic-lab.dmg"
enum Updater {
    static var current: Int { Int(Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "0") ?? 0 }
    // Calls back with the newest build number, or nil if it can't tell (offline, or the repository is private).
    static func latest(_ done: @escaping (Int?) -> Void) {
        var req = URLRequest(url: URL(string: "https://api.github.com/repos/\(kRepo)/releases/latest")!)
        req.setValue("application/vnd.github+json", forHTTPHeaderField: "Accept")
        req.timeoutInterval = 15
        URLSession.shared.dataTask(with: req) { data, _, _ in
            var n: Int? = nil
            if let data = data, let j = try? JSONSerialization.jsonObject(with: data) as? [String: Any], let tag = j["tag_name"] as? String {
                n = Int(tag.filter { $0.isNumber })
            }
            DispatchQueue.main.async { done(n) }
        }.resume()
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, NSMenuItemValidation {
    var window: NSWindow!
    var web: WKWebView!
    let bridge = AIBridge()
    let sync = SyncBridge()
    let speech = SpeechBridge()

    func applicationDidFinishLaunching(_ n: Notification) {
        buildMenu()
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .default()
        cfg.userContentController.addScriptMessageHandler(bridge, contentWorld: .page, name: "ai")
        cfg.userContentController.addScriptMessageHandler(sync, contentWorld: .page, name: "sync")
        cfg.userContentController.addScriptMessageHandler(speech, contentWorld: .page, name: "speech")
        cfg.userContentController.addUserScript(WKUserScript(source: shim, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        cfg.preferences.setValue(true, forKey: "developerExtrasEnabled")
        web = WKWebView(frame: .zero, configuration: cfg)
        web.navigationDelegate = self
        speech.web = web
        web.uiDelegate = self
        web.allowsMagnification = true
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1200, height: 860),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                          backing: .buffered, defer: false)
        window.title = "Arabic lab"
        window.minSize = NSSize(width: 380, height: 560)
        window.contentView = web
        window.setFrameAutosaveName("MainWindow")
        if !window.setFrameUsingName("MainWindow") { window.center() }
        window.makeKeyAndOrderFront(nil)
        loadApp()
        NSApp.activate(ignoringOtherApps: true)
        DispatchQueue.main.asyncAfter(deadline: .now() + 4) { self.checkUpdates(quiet: true) }
    }

    func loadApp() {
        guard let dir = Bundle.main.resourceURL?.appendingPathComponent("web") else { return }
        web.loadFileURL(dir.appendingPathComponent("index.html"), allowingReadAccessTo: dir)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { true }
    // Pick up progress saved on another Mac when the app comes to the front.
    func applicationDidBecomeActive(_ n: Notification) { web?.evaluateJavaScript("window.AL && AL.E && AL.E.initSync && AL.E.initSync()", completionHandler: nil) }
    @objc func chooseSync(_ s: Any?) {
        sync.choose { p in if p != nil { self.web.evaluateJavaScript("AL.E.initSync().then(() => AL.render())", completionHandler: nil) } }
    }
    @objc func stopSync(_ s: Any?) { UserDefaults.standard.removeObject(forKey: kSyncFolder); web.reload() }
    @objc func revealSync(_ s: Any?) { if let f = sync.file, FileManager.default.fileExists(atPath: f.path) { NSWorkspace.shared.activateFileViewerSelecting([f]) } else if let d = sync.folder { NSWorkspace.shared.open(d) } }

    // Open web links (guidelines, resources) in the default browser; keep the app itself in the window.
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let u = a.request.url, let s = u.scheme, ["http", "https", "mailto"].contains(s), a.targetFrame?.isMainFrame != false || a.navigationType == .linkActivated {
            if s == "https" && (u.host ?? "").contains("fonts.") { return decisionHandler(.allow) }
            NSWorkspace.shared.open(u); return decisionHandler(.cancel)
        }
        decisionHandler(.allow)
    }
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url { NSWorkspace.shared.open(u) }
        return nil
    }
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let al = NSAlert(); al.messageText = m; al.runModal(); completionHandler()
    }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let al = NSAlert(); al.messageText = m; al.addButton(withTitle: "OK"); al.addButton(withTitle: "Cancel")
        completionHandler(al.runModal() == .alertFirstButtonReturn)
    }

    // A page's "choose a file" button (loading a filled-in review sheet) does nothing unless the app shows the panel.
    func webView(_ w: WKWebView, runOpenPanelWith p: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.canChooseFiles = true; panel.canChooseDirectories = false; panel.allowsMultipleSelection = p.allowsMultipleSelection
        panel.directoryURL = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask).first
        completionHandler(panel.runModal() == .OK ? panel.urls : nil)
    }

    @objc func setKey(_ s: Any?) {
        let al = NSAlert()
        al.messageText = "Turn on the Claude conversation partner"
        al.informativeText = "Paste an Anthropic API key from console.anthropic.com. It is saved in your Mac’s Keychain and only sent to Anthropic. Usage is billed to that account."
        let f = NSSecureTextField(frame: NSRect(x: 0, y: 0, width: 320, height: 24))
        f.placeholderString = "sk-ant-…"
        al.accessoryView = f
        al.addButton(withTitle: "Save"); al.addButton(withTitle: "Cancel")
        al.window.initialFirstResponder = f
        if al.runModal() == .alertFirstButtonReturn {
            let v = f.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
            if !v.isEmpty { Keychain.set(v); web.reload() }
        }
    }
    @objc func removeKey(_ s: Any?) { Keychain.delete(); web.reload() }
    @objc func togglePreferOnDevice(_ s: Any?) {
        let d = UserDefaults.standard; d.set(!d.bool(forKey: kPreferOnDevice), forKey: kPreferOnDevice); web.reload()
    }
    @objc func aboutOnDevice(_ s: Any?) {
        let al = NSAlert()
        al.messageText = "Apple on-device AI"
        let state = OnDevice.problem.map { "Not available right now: \($0)." } ?? "Available on this Mac."
        al.informativeText = "\(state)\n\nWith no API key saved, the Talk partner runs on Apple’s on-device model: free, private and offline, but its Arabic is weaker than Claude’s. With a key saved, Claude is used unless you tick “Prefer On-Device AI”.\n\nNow using: \(AIBridge.provider == "apple" ? "Apple on-device AI" : AIBridge.provider == "claude" ? "Claude (API key)" : "nothing: Talk is off until you add a key")."
        al.runModal()
    }
    func validateMenuItem(_ m: NSMenuItem) -> Bool {
        if m.action == #selector(togglePreferOnDevice(_:)) {
            m.state = UserDefaults.standard.bool(forKey: kPreferOnDevice) ? .on : .off
            return OnDevice.available
        }
        if m.action == #selector(removeKey(_:)) { return Keychain.get() != nil }
        if m.action == #selector(stopSync(_:)) || m.action == #selector(revealSync(_:)) { return sync.folder != nil }
        return true
    }
    @objc func checkUpdatesMenu(_ s: Any?) { checkUpdates(quiet: false) }
    func checkUpdates(quiet: Bool) {
        let skip = UserDefaults.standard.integer(forKey: "SkipBuild")
        Updater.latest { n in
            let cur = Updater.current
            guard let n = n else {
                if !quiet {
                    let al = NSAlert(); al.messageText = "Couldn’t check for updates"
                    al.informativeText = "You can download the newest version from the Releases page on GitHub."
                    al.addButton(withTitle: "Open Releases Page"); al.addButton(withTitle: "Cancel")
                    if al.runModal() == .alertFirstButtonReturn { NSWorkspace.shared.open(URL(string: "https://github.com/\(kRepo)/releases/latest")!) }
                }
                return
            }
            if n > cur && (!quiet || n != skip) {
                let al = NSAlert(); al.messageText = "A new version is available"
                al.informativeText = "Build \(n) is ready (you have build \(cur)). Download it, open the DMG and drag the app into Applications, replacing this one. Your progress is kept."
                al.addButton(withTitle: "Download"); al.addButton(withTitle: "Later")
                if quiet { al.addButton(withTitle: "Skip This Version") }
                let r = al.runModal()
                if r == .alertFirstButtonReturn { NSWorkspace.shared.open(URL(string: kDmgURL)!) }
                else if r == .alertThirdButtonReturn { UserDefaults.standard.set(n, forKey: "SkipBuild") }
            } else if !quiet {
                let al = NSAlert(); al.messageText = "You’re up to date"; al.informativeText = "Build \(cur) is the newest version."; al.runModal()
            }
        }
    }
    @objc func reloadApp(_ s: Any?) { web.reload() }
    @objc func zoomIn(_ s: Any?) { web.pageZoom = min(2, web.pageZoom + 0.1) }
    @objc func zoomOut(_ s: Any?) { web.pageZoom = max(0.6, web.pageZoom - 0.1) }
    @objc func zoomReset(_ s: Any?) { web.pageZoom = 1 }
    @objc func go(_ s: NSMenuItem) { web.evaluateJavaScript("location.hash='\(s.representedObject as? String ?? "home")'") }

    func buildMenu() {
        let main = NSMenu()
        func add(_ title: String, _ items: [NSMenuItem]) { let m = NSMenu(title: title); items.forEach { m.addItem($0) }; let i = NSMenuItem(); i.submenu = m; main.addItem(i) }
        func item(_ t: String, _ a: Selector?, _ k: String = "", _ mods: NSEvent.ModifierFlags = .command) -> NSMenuItem { let i = NSMenuItem(title: t, action: a, keyEquivalent: k); i.keyEquivalentModifierMask = mods; return i }
        add("Arabic lab", [item("About Arabic lab", #selector(NSApplication.orderFrontStandardAboutPanel(_:))), item("Check for Updates…", #selector(checkUpdatesMenu(_:))), .separator(),
            item("Hide", #selector(NSApplication.hide(_:)), "h"), item("Hide Others", #selector(NSApplication.hideOtherApplications(_:)), "h", [.command, .option]), .separator(),
            item("Quit Arabic lab", #selector(NSApplication.terminate(_:)), "q")])
        add("Edit", [item("Undo", Selector(("undo:")), "z"), item("Redo", Selector(("redo:")), "Z"), .separator(),
            item("Cut", #selector(NSText.cut(_:)), "x"), item("Copy", #selector(NSText.copy(_:)), "c"), item("Paste", #selector(NSText.paste(_:)), "v"), item("Select All", #selector(NSText.selectAll(_:)), "a")])
        let nav: [(String, String, String)] = [("Path", "path", "1"), ("Review", "review", "2"), ("Library", "library", "3"), ("Talk", "talk", "4"), ("Me", "me", "5")]
        add("Go", nav.map { t, r, k in let i = item(t, #selector(go(_:)), k); i.representedObject = r; return i })
        add("View", [item("Reload", #selector(reloadApp(_:)), "r"), .separator(), item("Zoom In", #selector(zoomIn(_:)), "+"), item("Zoom Out", #selector(zoomOut(_:)), "-"), item("Actual Size", #selector(zoomReset(_:)), "0"), .separator(),
            item("Enter Full Screen", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control])])
        add("AI", [item("Set Anthropic API Key…", #selector(setKey(_:)), "k", [.command, .shift]), item("Remove API Key", #selector(removeKey(_:))), .separator(),
            item("Prefer On-Device AI", #selector(togglePreferOnDevice(_:))), item("About On-Device AI…", #selector(aboutOnDevice(_:)))])
        add("Sync", [item("Choose Sync Folder…", #selector(chooseSync(_:))), item("Show Sync File", #selector(revealSync(_:))), item("Stop Syncing", #selector(stopSync(_:)))])
        let w = NSMenu(title: "Window"); w.addItem(item("Minimize", #selector(NSWindow.performMiniaturize(_:)), "m")); let wi = NSMenuItem(); wi.submenu = w; main.addItem(wi); NSApp.windowsMenu = w
        NSApp.mainMenu = main
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()

