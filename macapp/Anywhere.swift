// Arabic lab — looking up Arabic selected in any other app.
// Two ways in, and neither needs a permission: a macOS Service (Look Up in Arabic lab, which gets the selected text from the other app and has a
// shortcut that can be changed in System Settings), and a shortcut that looks up what was last copied, for apps without Services.
// The page works out the answer (js/anywhere.js) and gives it as HTML; this file only shows it in a small window over the other app.
import Cocoa
import WebKit
import Carbon.HIToolbox

let kLookKeys = "⇧⌘E"          // the Service's shortcut, as NSServices in build.sh sets it
let kLookCopied = "⌃⌥A"

final class LookPanel: NSPanel {
    override var canBecomeKey: Bool { true }   // so Esc and Tab work, although the other app stays in front
}

final class Anywhere: NSObject, WKScriptMessageHandler, WKScriptMessageHandlerWithReply, WKNavigationDelegate {
    weak var web: WKWebView?
    var openMain: () -> Void = {}
    private var panel: LookPanel?
    private var view: WKWebView?
    private var hotKey: EventHotKeyRef?
    private var outside: Any?
    private var waiting: String?      // asked for before the page was ready
    private var ready = false
    private var at = NSPoint.zero     // where the pointer was, which is beside the selection

    func start() {
        NSRegisterServicesProvider(self, NSServiceProviderName("Arabic lab"))   // the name must match NSPortName in build.sh
        NSUpdateDynamicServices()
        var kind = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
        InstallEventHandler(GetApplicationEventTarget(), { _, _, me in
            guard let me = me else { return noErr }
            let a = Unmanaged<Anywhere>.fromOpaque(me).takeUnretainedValue()
            DispatchQueue.main.async { a.show(NSPasteboard.general.string(forType: .string) ?? "") }
            return noErr
        }, 1, &kind, Unmanaged.passUnretained(self).toOpaque(), nil)
        RegisterEventHotKey(UInt32(kVK_ANSI_A), UInt32(controlKey | optionKey), EventHotKeyID(signature: OSType(0x4152_4C42), id: 1), GetApplicationEventTarget(), 0, &hotKey)
    }

    // The Service. Its name here must match NSMessage in build.sh.
    @objc func lookUpArabic(_ board: NSPasteboard, userData: String?, error: AutoreleasingUnsafeMutablePointer<NSString>) {
        show(board.string(forType: .string) ?? "")
    }

    // The page has loaded, so it can answer. A Service can open the app, and then its text comes first.
    func pageReady() {
        ready = true
        if let t = waiting { waiting = nil; show(t, moved: false) }
    }

    // The page's process ended. What is asked for now waits until the page is back.
    func pageGone() { ready = false }

    func show(_ text: String, moved: Bool = true) {
        if moved { at = NSEvent.mouseLocation }
        guard ready, let web = web else { waiting = text; return }
        // meaning.js and the rest are there once the page has loaded, but a page that failed to load must not leave the person waiting.
        web.callAsyncJavaScript("return window.AL && AL.anywhere ? await AL.anywhere.show(text) : ''", arguments: ["text": String(text.prefix(6000))], in: nil, in: .page) { r in
            if case .success(let v) = r, let html = v as? String, !html.isEmpty { self.draw(html) } else { NSSound.beep() }
        }
    }

    private func draw(_ html: String) {
        if panel == nil { make() }
        view?.loadHTMLString(html, baseURL: nil)
    }
    private func make() {
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .nonPersistent()
        cfg.userContentController.add(self, contentWorld: .page, name: "look")
        let v = WKWebView(frame: NSRect(x: 0, y: 0, width: 380, height: 180), configuration: cfg)
        v.navigationDelegate = self
        let p = LookPanel(contentRect: v.frame, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        p.level = .floating
        p.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]   // over full-screen apps too
        p.isOpaque = false; p.backgroundColor = .clear; p.hasShadow = true
        p.hidesOnDeactivate = false; p.isReleasedWhenClosed = false; p.isMovableByWindowBackground = true
        v.wantsLayer = true; v.layer?.cornerRadius = 14; v.layer?.masksToBounds = true
        p.contentView = v
        panel = p; view = v
    }
    // The window opens under the pointer, or above it when there is no room, and never off the screen.
    private func place(height: CGFloat) {
        guard let p = panel else { return }
        let screen = (NSScreen.screens.first { NSMouseInRect(at, $0.frame, false) } ?? NSScreen.main)?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1200, height: 800)
        let h = min(max(height, 90), min(560, screen.height - 24)), w: CGFloat = 380
        if p.isVisible {   // it grew or shrank after a button: keep its top where it is
            let top = p.frame.maxY
            p.setFrame(NSRect(x: p.frame.minX, y: max(screen.minY + 8, top - h), width: w, height: h), display: true)
            return
        }
        let x = min(max(at.x - w / 2, screen.minX + 12), screen.maxX - w - 12)
        var y = at.y - h - 18
        if y < screen.minY + 8 { y = min(at.y + 24, screen.maxY - h - 8) }
        p.setFrame(NSRect(x: x, y: y, width: w, height: h), display: true)
        p.makeKeyAndOrderFront(nil)
        if outside == nil { outside = NSEvent.addGlobalMonitorForEvents(matching: [.leftMouseDown, .rightMouseDown]) { [weak self] _ in self?.close() } }
    }
    func close() {
        if let o = outside { NSEvent.removeMonitor(o); outside = nil }
        panel?.orderOut(nil)
    }

    // The buttons in the small window.
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let m = message.body as? [String: Any], let a = m["a"] as? String else { return }
        if a == "size" { place(height: CGFloat((m["h"] as? NSNumber)?.doubleValue ?? 180)); return }
        if a == "close" { close(); return }
        web?.callAsyncJavaScript("return await AL.anywhere.act({ a, i })", arguments: ["a": a, "i": (m["i"] as? NSNumber)?.intValue ?? 0], in: nil, in: .page) { r in
            guard case .success(let v) = r else { return }
            if let html = v as? String { self.draw(html); return }
            guard let o = v as? [String: Any] else { return }
            if o["open"] != nil { self.close(); self.openMain() } else if o["close"] != nil { self.close() }
        }
    }
    // Only the page made above is ever shown in it.
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(a.request.url?.scheme == "about" ? .allow : .cancel)
    }

    // The card in Settings.
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        guard let body = message.body as? [String: Any], let op = body["op"] as? String else { return replyHandler(nil, "bad request") }
        switch op {
        case "info": replyHandler(["keys": kLookKeys, "copied": kLookCopied], nil)
        case "show": show(body["text"] as? String ?? ""); replyHandler(true, nil)
        case "keys":
            if let u = URL(string: "x-apple.systempreferences:com.apple.preference.keyboard?Shortcuts") { NSWorkspace.shared.open(u) }
            replyHandler(true, nil)
        default: replyHandler(nil, "unknown op")
        }
    }
}
