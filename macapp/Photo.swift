// Arabic lab — reading the Arabic in a photo, with the text recognition built into macOS. The photo never leaves the Mac.
// Answers { lines: [{ text, words: [{ text, x, y, w, h }] }] }, with places from 0 to 1 counted from the top left, as js/photo.js expects.
import Foundation
import Vision
import WebKit

final class PhotoBridge: NSObject, WKScriptMessageHandlerWithReply {
    // Arabic came to this in macOS 14. Before that the page uses its own reader.
    static let languages: [String] = {
        let r = VNRecognizeTextRequest()
        r.recognitionLevel = .accurate
        return ((try? r.supportedRecognitionLanguages()) ?? []).filter { $0.hasPrefix("ar") }
    }()
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard let body = message.body as? [String: Any], let op = body["op"] as? String else { return replyHandler(nil, "bad request") }
        if op == "ok" { return replyHandler(!PhotoBridge.languages.isEmpty, nil) }
        guard op == "read", let b64 = body["base64"] as? String, let data = Data(base64Encoded: b64) else { return replyHandler(nil, "bad request") }
        DispatchQueue.global(qos: .userInitiated).async {
            let req = VNRecognizeTextRequest()
            req.recognitionLevel = .accurate
            req.recognitionLanguages = PhotoBridge.languages
            req.usesLanguageCorrection = true
            var lines: [[String: Any]] = []
            var problem: String?
            do {
                try VNImageRequestHandler(data: data, options: [:]).perform([req])
                for o in req.results ?? [] {
                    guard let best = o.topCandidates(1).first else { continue }
                    var words: [[String: Any]] = []
                    let s = best.string
                    s.enumerateSubstrings(in: s.startIndex..., options: .byWords) { w, range, _, _ in
                        guard let w = w else { return }
                        let box = ((try? best.boundingBox(for: range)) ?? nil)?.boundingBox ?? o.boundingBox
                        words.append(["text": w, "x": box.minX, "y": 1 - box.maxY, "w": box.width, "h": box.height])
                    }
                    lines.append(["text": s, "words": words])
                }
            } catch { problem = "read failed" }
            DispatchQueue.main.async { if let p = problem { replyHandler(nil, p) } else { replyHandler(["lines": lines], nil) } }
        }
    }
}
