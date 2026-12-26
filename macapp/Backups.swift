// Arabic lab: daily copies of the progress, as files (the page side is js/backups.js, which decides what to keep).
// They are in ~/Library/Application Support/Arabic lab/Backups, and also in a Backups folder next to the synced file if there is one.
import Foundation
import WebKit

final class BackupBridge: NSObject, WKScriptMessageHandlerWithReply {
    // The folder progress is synced to, or nil.
    var cloud: () -> URL? = { nil }
    private let work = DispatchQueue(label: "backups", qos: .utility)
    // Only names the page makes: nothing else in these folders is ever listed, read, changed or removed.
    nonisolated private let name = try! NSRegularExpression(pattern: "^Arabic lab \\d{4}-\\d\\d-\\d\\d(?: at \\d\\d\\.\\d\\d\\.\\d\\d [a-z]+)?\\.json$")
    nonisolated private func ours(_ s: String) -> Bool { name.firstMatch(in: s, range: NSRange(s.startIndex..., in: s)) != nil }
    private var home: URL? {
        FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first?.appendingPathComponent("Arabic lab/Backups", isDirectory: true)
    }
    nonisolated private func names(_ dir: URL) -> [String] { ((try? FileManager.default.contentsOfDirectory(atPath: dir.path)) ?? []).filter(ours) }

    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard let body = message.body as? [String: Any], let op = body["op"] as? String, let home = home else { return replyHandler(nil, "bad request") }
        let file = body["name"] as? String ?? "", text = body["text"] as? String
        guard op == "list" || ours(file) else { return replyHandler(nil, "bad name") }
        let far = cloud()?.appendingPathComponent("Backups", isDirectory: true)
        let fm = FileManager.default
        let answer = { (v: Any?, e: String?) in DispatchQueue.main.async { replyHandler(v, e) } }
        work.async {
            switch op {
            case "list":
                answer(Array(Set(self.names(home) + (far.map(self.names) ?? []))), nil)
            case "read":
                if let t = try? String(contentsOf: home.appendingPathComponent(file), encoding: .utf8), !t.isEmpty { return answer(t, nil) }
                guard let f = far?.appendingPathComponent(file) else { return answer(nil, "read failed") }
                var got: String? = nil; var err: NSError? = nil
                NSFileCoordinator().coordinate(readingItemAt: f, options: [], error: &err) { u in got = try? String(contentsOf: u, encoding: .utf8) }
                answer(got, got == nil ? "read failed" : nil)
            case "write":
                guard let text = text else { return answer(nil, "bad request") }
                do {
                    try fm.createDirectory(at: home, withIntermediateDirectories: true)
                    try text.write(to: home.appendingPathComponent(file), atomically: true, encoding: .utf8)
                    answer(true, nil)
                } catch { answer(nil, "write failed: \((error as NSError).domain) \((error as NSError).code)") }
                // The cloud copy is an extra one, so a drive that is offline doesn't count as a failure.
                if let far = far, (try? fm.createDirectory(at: far, withIntermediateDirectories: true)) != nil {
                    try? text.write(to: far.appendingPathComponent(file), atomically: true, encoding: .utf8)
                }
            case "remove":
                for d in [home, far].compactMap({ $0 }) { try? fm.removeItem(at: d.appendingPathComponent(file)) }
                answer(true, nil)
            default:
                answer(nil, "unknown op")
            }
        }
    }
}
