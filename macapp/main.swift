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
    // Cloud drives already signed in on this Mac. Their own apps do the uploading, so Arabic lab needs no account.
    struct Place { let id: String; let name: String; let detail: String; let root: URL }
    var places: [Place] {
        let fm = FileManager.default, lib = fm.homeDirectoryForCurrentUser.appendingPathComponent("Library")
        var out: [Place] = []
        let icloud = lib.appendingPathComponent("Mobile Documents/com~apple~CloudDocs", isDirectory: true)
        if fm.fileExists(atPath: icloud.path) { out.append(Place(id: "icloud", name: "iCloud Drive", detail: "", root: icloud)) }
        // Google Drive, OneDrive and Dropbox appear here as "GoogleDrive-name@gmail.com", "OneDrive-Personal", "Dropbox".
        let storage = lib.appendingPathComponent("CloudStorage", isDirectory: true)
        let known = [("GoogleDrive", "Google Drive"), ("OneDrive", "OneDrive"), ("Dropbox", "Dropbox")]
        for dir in ((try? fm.contentsOfDirectory(atPath: storage.path)) ?? []).sorted() {
            guard let k = known.first(where: { dir == $0.0 || dir.hasPrefix($0.0 + "-") }) else { continue }
            out.append(Place(id: dir, name: k.1, detail: String(dir.dropFirst(k.0.count + 1)), root: storage.appendingPathComponent(dir, isDirectory: true)))
        }
        return out
    }
    // The drive the current folder is in, if any.
    var current: Place? { folder.flatMap { f in places.first { f.path == $0.root.path || f.path.hasPrefix($0.root.path + "/") } } }
    // Save in an "Arabic lab" folder on a cloud drive. Asks for the folder if it can't be made there.
    func use(_ id: String, _ done: @escaping (String?) -> Void) {
        guard let p = places.first(where: { $0.id == id }) else { return done(nil) }
        // Off the main thread: macOS may ask for permission to open the drive.
        DispatchQueue.global(qos: .userInitiated).async {
            let fm = FileManager.default
            let base = p.name == "Google Drive" ? p.root.appendingPathComponent("My Drive", isDirectory: true) : p.root
            let mine = base.appendingPathComponent("Arabic lab", isDirectory: true)
            let ok = fm.fileExists(atPath: base.path) && (try? fm.createDirectory(at: mine, withIntermediateDirectories: true)) != nil
            DispatchQueue.main.async {
                if ok { UserDefaults.standard.set(mine.path, forKey: kSyncFolder); done(mine.path) } else { self.choose(in: p.root, done) }
            }
        }
    }
    func choose(in start: URL? = nil, _ done: (String?) -> Void) {
        let panel = NSOpenPanel()
        panel.canChooseDirectories = true; panel.canChooseFiles = false; panel.canCreateDirectories = true
        panel.prompt = "Save Here"
        panel.message = "Choose a folder that iCloud Drive, Google Drive or Dropbox keeps in sync. Choose the same folder on your other Macs."
        panel.directoryURL = start ?? folder ?? places.first?.root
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
        case "places":
            // The folder's own name stands in when it isn't on a drive we know.
            replyHandler(["current": folder == nil ? "" : current?.id ?? "folder", "name": folder == nil ? "" : current?.name ?? folder!.lastPathComponent,
                          "places": places.map { ["id": $0.id, "name": $0.name, "detail": $0.detail] }] as [String: Any], nil)
        case "use":
            use(body["id"] as? String ?? "") { replyHandler($0, nil) }
        case "off":
            UserDefaults.standard.removeObject(forKey: kSyncFolder); replyHandler(true, nil)
        case "read":
            guard let f = file, let dir = folder else { return replyHandler(nil, nil) }
            DispatchQueue.global(qos: .userInitiated).async {
                // Answers nil only when there is no saved copy yet. A copy that can't be read is an error, so the page doesn't write over it.
                // iCloud may have offloaded the file (older macOS leaves a ".name.icloud" placeholder): a coordinated read brings it back.
                var there: ObjCBool = false
                var text: String? = nil; var problem: String? = nil
                if !fm.fileExists(atPath: dir.path, isDirectory: &there) || !there.boolValue { problem = "folder missing" }
                else if fm.fileExists(atPath: f.path) || fm.fileExists(atPath: dir.appendingPathComponent("." + kSyncFile + ".icloud").path) {
                    var err: NSError? = nil
                    NSFileCoordinator().coordinate(readingItemAt: f, options: [], error: &err) { u in text = try? String(contentsOf: u, encoding: .utf8) }
                    if text == nil || text == "" { problem = "read failed" }
                }
                DispatchQueue.main.async { replyHandler(text, problem) }
            }
        case "write":
            guard let f = file, let text = body["text"] as? String else { return replyHandler(nil, nil) }
            DispatchQueue.global(qos: .utility).async {
                var ok = false; var err: NSError? = nil
                NSFileCoordinator().coordinate(writingItemAt: f, options: .forReplacing, error: &err) { u in
                    // In Google Drive, write into the same file: swapping in a new one could make it a different document there,
                    // and the Android app would go on reading the old one.
                    let swap = !u.path.contains("/CloudStorage/GoogleDrive")
                    ok = (try? text.write(to: u, atomically: swap, encoding: .utf8)) != nil
                }
                DispatchQueue.main.async { replyHandler(ok, nil) }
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

final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, NSMenuItemValidation {
    var window: NSWindow!
    var web: WKWebView!
    let bridge = AIBridge()
    let sync = SyncBridge()
    let speech = SpeechBridge()
    let remind = ReminderBridge()
    let anywhere = Anywhere()
    let photo = PhotoBridge()
    let backups = BackupBridge()
    let about = AppBridge()
    let updater = Updater()

    func applicationDidFinishLaunching(_ n: Notification) {
        buildMenu()
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .default()
        cfg.mediaTypesRequiringUserActionForPlayback = []   // a new word plays its recording by itself, as the computer voice does
        cfg.userContentController.addScriptMessageHandler(bridge, contentWorld: .page, name: "ai")
        cfg.userContentController.addScriptMessageHandler(sync, contentWorld: .page, name: "sync")
        cfg.userContentController.addScriptMessageHandler(speech, contentWorld: .page, name: "speech")
        cfg.userContentController.addScriptMessageHandler(remind, contentWorld: .page, name: "remind")
        cfg.userContentController.addScriptMessageHandler(anywhere, contentWorld: .page, name: "anywhere")
        cfg.userContentController.addScriptMessageHandler(photo, contentWorld: .page, name: "photo")
        cfg.userContentController.addScriptMessageHandler(backups, contentWorld: .page, name: "backups")
        cfg.userContentController.addScriptMessageHandler(about, contentWorld: .page, name: "app")
        backups.cloud = { [weak self] in self?.sync.folder }
        about.checkUpdates = { [weak self] in self?.checkUpdates(quiet: false) }
        // Looking up Arabic from another app has to work while this window is closed or hidden.
        if #available(macOS 14.0, *) { cfg.preferences.inactiveSchedulingPolicy = .none }
        cfg.userContentController.addUserScript(WKUserScript(source: shim, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        cfg.preferences.setValue(true, forKey: "developerExtrasEnabled")
        web = WKWebView(frame: .zero, configuration: cfg)
        web.navigationDelegate = self
        speech.web = web
        updater.web = web
        web.uiDelegate = self
        web.allowsMagnification = true
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1200, height: 860),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                          backing: .buffered, defer: false)
        window.title = "Arabic lab"
        window.isReleasedWhenClosed = false
        window.minSize = NSSize(width: 380, height: 560)
        window.contentView = web
        window.setFrameAutosaveName("MainWindow")
        if !window.setFrameUsingName("MainWindow") { window.center() }
        window.makeKeyAndOrderFront(nil)
        anywhere.web = web
        anywhere.openMain = { [weak self] in self?.showMain() }
        anywhere.start()
        loadApp()
        NSApp.activate(ignoringOtherApps: true)
        DispatchQueue.main.asyncAfter(deadline: .now() + 4) { self.checkUpdates(quiet: true) }
    }

    func loadApp() {
        guard let dir = Bundle.main.resourceURL?.appendingPathComponent("web") else { return }
        web.loadFileURL(dir.appendingPathComponent("index.html"), allowingReadAccessTo: dir)
    }

    // Closing the window leaves the app in the Dock, so that the shortcut goes on working in other apps. Quit ends it.
    func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { false }
    func applicationShouldHandleReopen(_ s: NSApplication, hasVisibleWindows: Bool) -> Bool { if !window.isVisible { showMain() }; return true }
    func showMain() { if window.isMiniaturized { window.deminiaturize(nil) }; window.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true) }
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        anywhere.pageReady()
        if stopped { stopped = false; w.evaluateJavaScript("window.AL && AL.report && AL.report.note('The page stopped and was opened again')", completionHandler: nil) }
    }

    // macOS runs the page in a process of its own, and can end it to free memory; it can also crash. Without this the window would stay blank.
    // The reload keeps the address, so the same page comes back, and js/around.js finds the place on it. A page that stops again and again
    // is given up for the first page, and then for a question, so that it can't go round for ever.
    private var stops: [Date] = []
    private var stopped = false
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) {
        anywhere.pageGone(); stopped = true
        stops = stops.filter { Date().timeIntervalSince($0) < 60 } + [Date()]
        if stops.count < 3 && w.url != nil { w.reload(); return }
        if stops.count < 4 { loadApp(); return }
        // Not from inside WebKit's own call: the question waits for an answer.
        DispatchQueue.main.async {
            let al = NSAlert(); al.messageText = "Arabic lab’s page keeps stopping"
            al.informativeText = "Your progress is saved on this Mac. Try again, or quit and open Arabic lab again. If it goes on, restart the Mac."
            al.addButton(withTitle: "Try Again"); al.addButton(withTitle: "Quit")
            if al.runModal() == .alertFirstButtonReturn { self.stops = []; self.loadApp() } else { NSApp.terminate(nil) }
        }
    }
    // Pick up progress saved on another Mac when the app comes to the front.
    func applicationDidBecomeActive(_ n: Notification) {
        web?.evaluateJavaScript("window.AL && AL.E && AL.E.initSync && AL.E.initSync()", completionHandler: nil)
        if Date().timeIntervalSince(lastLook) > 12 * 3600 { checkUpdates(quiet: true) }
    }
    @objc func chooseSync(_ s: Any?) {
        web.evaluateJavaScript("AL.E.saveTo('folder').then(() => AL.render())", completionHandler: nil)
    }
    @objc func stopSync(_ s: Any?) { web.evaluateJavaScript("AL.E.saveTo('device').then(() => AL.render())", completionHandler: nil) }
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
    // Quietly: a few seconds after opening, then when the app comes to the front and the last look was half a day ago. Never in the middle of a lesson.
    private var lastLook = Date()
    func checkUpdates(quiet: Bool) {
        if updater.busy { return }
        lastLook = Date()
        let skip = UserDefaults.standard.integer(forKey: "SkipBuild")
        Updater.latest { r in
            let cur = Updater.current
            guard let r = r else {
                if !quiet {
                    let al = NSAlert(); al.messageText = "Couldn’t check for updates"
                    al.informativeText = "You can download the newest version from the Releases page on GitHub."
                    al.addButton(withTitle: "Open Releases Page"); al.addButton(withTitle: "Cancel")
                    if al.runModal() == .alertFirstButtonReturn { NSWorkspace.shared.open(URL(string: kReleases)!) }
                }
                return
            }
            if r.build <= cur {
                if !quiet { let al = NSAlert(); al.messageText = "You’re up to date"; al.informativeText = "Build \(cur) is the newest version."; al.runModal() }
                return
            }
            if !quiet { return self.offer(r, quiet: false) }
            if r.build == skip { return }
            self.web.evaluateJavaScript("!!(window.AL && AL.L && AL.L.active())") { busy, _ in
                if busy as? Bool == true { self.lastLook = .distantPast } else { self.offer(r, quiet: true) }
            }
        }
    }
    func offer(_ r: Release, quiet: Bool) {
        if updater.busy { return }
        let al = NSAlert(); al.messageText = "A new version is available"
        al.informativeText = "Build \(r.build) is ready (you have build \(Updater.current)). Arabic lab closes, updates itself and opens again. Your progress is kept, and copied first."
        al.addButton(withTitle: "Update and Restart"); al.addButton(withTitle: "Later")
        if quiet { al.addButton(withTitle: "Skip This Version") }
        let a = al.runModal()
        if a == .alertFirstButtonReturn { updater.install(r) }
        else if a == .alertThirdButtonReturn { UserDefaults.standard.set(r.build, forKey: "SkipBuild") }
    }
    @objc func reportProblem(_ s: Any?) { showMain(); web.evaluateJavaScript("AL.report.open()", completionHandler: nil) }
    @objc func reloadApp(_ s: Any?) { web.reload() }
    @objc func zoomIn(_ s: Any?) { web.pageZoom = min(2, web.pageZoom + 0.1) }
    @objc func zoomOut(_ s: Any?) { web.pageZoom = max(0.6, web.pageZoom - 0.1) }
    @objc func zoomReset(_ s: Any?) { web.pageZoom = 1 }
    @objc func go(_ s: NSMenuItem) { showMain(); web.evaluateJavaScript("AL.place.go('\(s.representedObject as? String ?? "path")')") }
    @objc func goBack(_ s: Any?) { showMain(); web.evaluateJavaScript("history.back()") }

    func buildMenu() {
        let main = NSMenu()
        func add(_ title: String, _ items: [NSMenuItem]) { let m = NSMenu(title: title); items.forEach { m.addItem($0) }; let i = NSMenuItem(); i.submenu = m; main.addItem(i) }
        func item(_ t: String, _ a: Selector?, _ k: String = "", _ mods: NSEvent.ModifierFlags = .command) -> NSMenuItem { let i = NSMenuItem(title: t, action: a, keyEquivalent: k); i.keyEquivalentModifierMask = mods; return i }
        add("Arabic lab", [item("About Arabic lab", #selector(NSApplication.orderFrontStandardAboutPanel(_:))), item("Check for Updates…", #selector(checkUpdatesMenu(_:))), .separator(),
            item("Hide", #selector(NSApplication.hide(_:)), "h"), item("Hide Others", #selector(NSApplication.hideOtherApplications(_:)), "h", [.command, .option]), .separator(),
            item("Quit Arabic lab", #selector(NSApplication.terminate(_:)), "q")])
        add("Edit", [item("Undo", Selector(("undo:")), "z"), item("Redo", Selector(("redo:")), "Z"), .separator(),
            item("Cut", #selector(NSText.cut(_:)), "x"), item("Copy", #selector(NSText.copy(_:)), "c"), item("Paste", #selector(NSText.paste(_:)), "v"), item("Select All", #selector(NSText.selectAll(_:)), "a")])
        let nav: [(String, String, String)] = [("Path", "path", "1"), ("Three Steps", "steps", "2"), ("Review", "review", "3"), ("Library", "library", "4"), ("Qur’an", "quranhome", "5"), ("Talk", "talk", "6"), ("Me", "me", "7")]   // the order of the menu in index.html
        let find = item("Search Everything", #selector(go(_:)), "k"); find.representedObject = "search"
        add("Go", nav.map { t, r, k in let i = item(t, #selector(go(_:)), k); i.representedObject = r; return i } + [.separator(), find, item("Back", #selector(goBack(_:)), "[")])
        add("View", [item("Reload", #selector(reloadApp(_:)), "r"), .separator(), item("Zoom In", #selector(zoomIn(_:)), "+"), item("Zoom Out", #selector(zoomOut(_:)), "-"), item("Actual Size", #selector(zoomReset(_:)), "0"), .separator(),
            item("Enter Full Screen", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control])])
        add("AI", [item("Set Anthropic API Key…", #selector(setKey(_:)), "k", [.command, .shift]), item("Remove API Key", #selector(removeKey(_:))), .separator(),
            item("Prefer On-Device AI", #selector(togglePreferOnDevice(_:))), item("About On-Device AI…", #selector(aboutOnDevice(_:)))])
        add("Sync", [item("Choose Sync Folder…", #selector(chooseSync(_:))), item("Show Sync File", #selector(revealSync(_:))), item("Stop Syncing", #selector(stopSync(_:)))])
        let w = NSMenu(title: "Window"); w.addItem(item("Minimize", #selector(NSWindow.performMiniaturize(_:)), "m")); let wi = NSMenuItem(); wi.submenu = w; main.addItem(wi); NSApp.windowsMenu = w
        let new = item("What’s New", #selector(go(_:))); new.representedObject = "new"
        let check = item("Check This Mac", #selector(go(_:))); check.representedObject = "check"
        let copies = item("Copies of Your Progress", #selector(go(_:))); copies.representedObject = "backups"
        add("Help", [item("Report a Problem…", #selector(reportProblem(_:))), .separator(), new, check, copies])
        NSApp.mainMenu = main
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()

