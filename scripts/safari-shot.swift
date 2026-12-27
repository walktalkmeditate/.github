// Saves what Safari's engine shows: safari-shot <url> <out.png> <scrollY> <width>
import WebKit

let arguments = CommandLine.arguments
let url = URL(string: arguments[1])!, out = URL(fileURLWithPath: arguments[2]), scroll = arguments[3], width = Int(arguments[4])!
let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
let frame = NSRect(x: 0, y: 0, width: width, height: 1000)
let window = NSWindow(contentRect: frame.offsetBy(dx: -9000, dy: 0), styleMask: .borderless, backing: .buffered, defer: false)
let view = WKWebView(frame: frame)
window.contentView = view
window.orderBack(nil)

final class Shot: NSObject, WKNavigationDelegate {
  func webView(_ view: WKWebView, didFinish navigation: WKNavigation!) {
    view.evaluateJavaScript("scrollTo(0,\(scroll));0") { _, _ in
      DispatchQueue.main.asyncAfter(deadline: .now() + 1.8) {
        let options = WKSnapshotConfiguration()
        options.snapshotWidth = NSNumber(value: width)
        view.takeSnapshot(with: options) { image, _ in
          guard let tiff = image?.tiffRepresentation, let png = NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:]) else { exit(1) }
          do { try png.write(to: out) } catch { exit(1) }
          exit(0)
        }
      }
    }
  }
}
let shot = Shot()
view.navigationDelegate = shot
view.load(URLRequest(url: url))
app.run()
