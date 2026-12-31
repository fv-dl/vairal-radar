import Combine
import EventKit
import EventKitUI
import UIKit
import WebKit

/// La vista web y todo lo que decide la app por ella: qué se abre dentro, qué fuera, los archivos y el calendario.
@MainActor
final class Navegador: NSObject, ObservableObject {
    /// Ya se ve la primera pantalla y se puede quitar la portada
    @Published private(set) var lista = false
    let web: WKWebView
    private let puente = Puente()
    private var limite: Task<Void, Never>?
    private var bajadas: [ObjectIdentifier: URL] = [:]
    private var haVuelto = false

    override init() {
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(ServidorWeb(), forURLScheme: Direcciones.esquema)
        c.defaultWebpagePreferences.preferredContentMode = .mobile
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = .audio // como Safari: solo empieza solo un vídeo sin sonido
        if Pruebas.activas { c.websiteDataStore = .nonPersistent() }
        web = WKWebView(frame: .zero, configuration: c)
        super.init()

        if let u = Bundle.main.url(forResource: "puente", withExtension: "js"), let js = try? String(contentsOf: u, encoding: .utf8) {
            web.configuration.userContentController.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        web.configuration.userContentController.addScriptMessageHandler(puente, contentWorld: .page, name: "vairal")
        puente.alVerse = { [weak self] in self?.lista = true }
        puente.ubicacion.alMoverse = { [weak self] d in
            self?.web.callAsyncJavaScript("window.vairalPunto?.(d)", arguments: ["d": d], in: nil, in: .page, completionHandler: nil)
        }

        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false // sin esto se ve un destello blanco al abrir
        web.backgroundColor = UIColor(named: "Cielo")
        web.scrollView.backgroundColor = .clear
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        // Deslizar desde el borde es «atrás». El gesto de WebKit no salta con las pantallas que cambian dentro de la misma página
        web.allowsBackForwardNavigationGestures = false
        let borde = UIPanGestureRecognizer(target: self, action: #selector(desdeElBorde))
        borde.maximumNumberOfTouches = 1
        borde.delegate = self
        web.addGestureRecognizer(borde)
        web.allowsLinkPreview = false
        #if DEBUG
        web.isInspectable = true
        #endif
        carga()
    }

    private func carga() {
        lista = false
        limite?.cancel()
        limite = Task { [weak self] in
            try? await Task.sleep(nanoseconds: 8_000_000_000) // pase lo que pase, la portada no se queda puesta
            if !Task.isCancelled { self?.lista = true }
        }
        if web.url == nil { web.load(URLRequest(url: URL(string: Direcciones.dentro)!)) } else { web.reload() }
    }

    @objc private func desdeElBorde(_ g: UIPanGestureRecognizer) {
        if g.state == .began { haVuelto = false }
        guard !haVuelto, g.state == .changed || g.state == .ended else { return }
        let d = g.translation(in: web)
        guard d.x > 70, d.x > abs(d.y) * 1.5 else { return }
        haVuelto = true // una vez por gesto
        web.evaluateJavaScript("history.back()", completionHandler: nil)
    }

    private func abreFuera(_ url: URL) {
        guard let destino = URL(string: Direcciones.haciaFuera(url.absoluteString)),
              ["https", "http", "tel", "mailto", "maps"].contains(destino.scheme?.lowercased() ?? "") else { return }
        UIApplication.shared.open(destino, options: [:], completionHandler: nil)
    }

    private func presenta(_ hoja: UIViewController) {
        var arriba = web.window?.rootViewController
        while let otra = arriba?.presentedViewController, !otra.isBeingDismissed { arriba = otra }
        arriba?.present(hoja, animated: true)
    }
}

// MARK: volver desde el borde

extension Navegador: UIGestureRecognizerDelegate {
    /// Solo cuenta si el dedo empieza pegado al borde izquierdo y hay una pantalla a la que volver
    func gestureRecognizer(_ g: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
        touch.location(in: web).x < 24 && web.canGoBack
    }

    func gestureRecognizerShouldBegin(_ g: UIGestureRecognizer) -> Bool {
        guard let v = (g as? UIPanGestureRecognizer)?.velocity(in: web) else { return true }
        return v.x > abs(v.y)
    }

    func gestureRecognizer(_ g: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith otro: UIGestureRecognizer) -> Bool { true }
}

// MARK: qué se abre dentro y qué fuera

extension Navegador: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping @MainActor @Sendable (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else { return decisionHandler(.cancel) }
        // Solo se guardan archivos que ha hecho la propia página
        if navigationAction.shouldPerformDownload {
            return decisionHandler(url.absoluteString.hasPrefix("blob:" + Direcciones.dentro) ? .download : .cancel)
        }
        if let marco = navigationAction.targetFrame, marco.isMainFrame ? esLaPagina(url) : esElReproductor(url) { return decisionHandler(.allow) }
        // Lo demás va fuera, y solo si lo ha tocado una persona
        if navigationAction.navigationType == .linkActivated { abreFuera(url) }
        decisionHandler(.cancel)
    }

    /// La guía y sus dos páginas de letra pequeña, que también se leen sin conexión. Las licencias enteras se abren fuera, donde sí hay botón de volver
    private func esLaPagina(_ url: URL) -> Bool {
        ["index.html", "creditos/index.html", "privacidad/index.html"].contains(ServidorWeb.ruta(de: url))
    }

    private func esElReproductor(_ url: URL) -> Bool {
        url.scheme == "https" && url.host == "www.tiktok.com" && url.path.hasPrefix("/player/") || url.absoluteString == "about:blank"
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        puente.ubicacion.olvida()
    }

    /// iOS cierra la página si falta memoria. Se abre otra vez donde estaba
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { carga() }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
}

extension Navegador: WKUIDelegate {
    /// La brújula. La página ya la pide solo cuando hace falta, así que no se pregunta dos veces
    func webView(_ webView: WKWebView, requestDeviceOrientationAndMotionPermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, decisionHandler: @escaping @MainActor @Sendable (WKPermissionDecision) -> Void) {
        decisionHandler(frame.isMainFrame && origin.protocol == Direcciones.esquema && origin.host == Direcciones.anfitrion ? .grant : .deny)
    }

    /// La app no usa la cámara ni el micrófono
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping @MainActor @Sendable (WKPermissionDecision) -> Void) {
        decisionHandler(.deny)
    }
}

// MARK: archivos que hace la página (la cita .ics y la postal .png)

extension Navegador: WKDownloadDelegate {
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping @MainActor @Sendable (URL?) -> Void) {
        let carpeta = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        try? FileManager.default.createDirectory(at: carpeta, withIntermediateDirectories: true)
        let nombre = (suggestedFilename as NSString).lastPathComponent
        let destino = carpeta.appendingPathComponent(nombre.isEmpty ? "vairal-radar" : nombre)
        bajadas[ObjectIdentifier(download)] = destino
        completionHandler(destino)
    }

    func download(_ download: WKDownload, didFailWithError error: any Error, resumeData: Data?) {
        if let archivo = bajadas.removeValue(forKey: ObjectIdentifier(download)) { tira(archivo) }
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let archivo = bajadas.removeValue(forKey: ObjectIdentifier(download)) else { return }
        if let texto = try? String(contentsOf: archivo, encoding: .utf8), let cita = Cita(ics: texto) {
            // Desde iOS 17 el editor del calendario no pide permiso. En iOS 16 la cita se comparte como archivo
            if #available(iOS 17.0, *) {
                tira(archivo)
                return apunta(cita)
            }
            try? Direcciones.haciaFuera(texto).write(to: archivo, atomically: true, encoding: .utf8)
        }
        let hoja = UIActivityViewController(activityItems: [archivo], applicationActivities: nil)
        hoja.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: archivo.deletingLastPathComponent()) }
        hoja.popoverPresentationController?.sourceView = web // en el iPad sale en un globo y necesita un punto
        hoja.popoverPresentationController?.sourceRect = CGRect(x: web.bounds.midX, y: web.bounds.maxY - 90, width: 1, height: 1)
        presenta(hoja)
    }

    private func tira(_ archivo: URL) { try? FileManager.default.removeItem(at: archivo.deletingLastPathComponent()) }
}

extension Navegador: EKEventEditViewDelegate {
    private func apunta(_ cita: Cita) {
        let almacen = EKEventStore(), evento = EKEvent(eventStore: almacen)
        evento.title = cita.titulo
        evento.location = cita.lugar
        evento.notes = cita.notas
        evento.startDate = cita.empieza
        evento.endDate = cita.acaba
        evento.addAlarm(EKAlarm(relativeOffset: -2 * 60 * 60))
        let editor = EKEventEditViewController()
        editor.eventStore = almacen
        editor.event = evento
        editor.editViewDelegate = self
        presenta(editor)
    }

    nonisolated func eventEditViewController(_ controller: EKEventEditViewController, didCompleteWith action: EKEventEditViewAction) {
        MainActor.assumeIsolated { controller.dismiss(animated: true) }
    }
}
