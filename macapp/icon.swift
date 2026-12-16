// Renders the app icon to a 1024px PNG: path given as the first argument. An orange tile with ض, like the app's logo.
import Cocoa
let s: CGFloat = 1024
let img = NSImage(size: NSSize(width: s, height: s))
img.lockFocus()
let r = NSRect(x: 80, y: 80, width: s - 160, height: s - 160)
let p = NSBezierPath(roundedRect: r, xRadius: 190, yRadius: 190)
NSGradient(colors: [NSColor(calibratedRed: 0.93, green: 0.45, blue: 0.27, alpha: 1), NSColor(calibratedRed: 0.80, green: 0.32, blue: 0.20, alpha: 1)])!.draw(in: p, angle: -70)
let font = NSFont(name: "Geeza Pro Bold", size: 560) ?? NSFont(name: "Geeza Pro", size: 560) ?? NSFont.boldSystemFont(ofSize: 560)
let para = NSMutableParagraphStyle(); para.alignment = .center
let str = NSAttributedString(string: "ض", attributes: [.font: font, .foregroundColor: NSColor(calibratedRed: 0.99, green: 0.97, blue: 0.94, alpha: 1), .paragraphStyle: para])
let sz = str.size()
str.draw(in: NSRect(x: 0, y: (s - sz.height) / 2 + 40, width: s, height: sz.height))
img.unlockFocus()
let rep = NSBitmapImageRep(data: img.tiffRepresentation!)!
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))
