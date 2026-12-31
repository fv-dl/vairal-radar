import Combine
import EventKit
import EventKitUI
import UIKit
import UIKit.UIGestureRecognizerSubclass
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

    override init() {
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(ServidorWeb(), forURLScheme: Direcciones.esquema)
        c.defaultWebpagePreferences.preferredContentMode = .mobile
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = .audio // como Safari: solo empieza solo un vídeo sin sonido
        if Pruebas.activas { c.websiteDataStore = .nonPersistent() }
        let vista = VistaConBorde(frame: .zero, configuration: c)
        web = vista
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
        vista.borde.cancelsTouchesInView = false
        vista.borde.delaysTouchesEnded = false
        vista.borde.alVolver = { [weak self] in self?.vuelve() }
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

    /// Si no hay a dónde volver, la página no hace nada
    private func vuelve() { web.evaluateJavaScript("history.back()", completionHandler: nil) }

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

/// El gesto va en la ventana y no en la vista web. A todo gesto puesto en la vista web o dentro de ella, WebKit lo hace esperar
/// a que la página conteste al primer movimiento del dedo, y si la página está ocupada contesta cuando el dedo ya se ha levantado.
private final class VistaConBorde: WKWebView {
    let borde = GestoDelBorde(target: nil, action: nil)

    override func didMoveToWindow() {
        super.didMoveToWindow()
        guard borde.view !== window else { return }
        borde.view?.removeGestureRecognizer(borde)
        window?.addGestureRecognizer(borde)
    }
}

/// Un dedo que empieza pegado al borde izquierdo y va hacia la derecha. Avisa él mismo desde los toques, una vez por gesto:
/// no depende de velocidades ni de estados, no espera a ningún otro gesto y no quita ni retrasa ningún toque a la página.
private final class GestoDelBorde: UIGestureRecognizer {
    var alVolver: (() -> Void)?
    private var dedo: UITouch?
    private var origen = CGPoint.zero

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
        super.touchesBegan(touches, with: event)
        guard dedo == nil, touches.count == 1, let toque = touches.first, let ventana = view as? UIWindow,
              ventana.rootViewController?.presentedViewController == nil, // con el calendario o compartir encima, no
              toque.location(in: ventana).x < ventana.safeAreaInsets.left + 24 else { // tumbado, la muesca queda a la izquierda
            state = .failed // tampoco con un segundo dedo
            return
        }
        dedo = toque
        origen = toque.location(in: ventana)
    }

    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent) {
        super.touchesMoved(touches, with: event)
        mira(touches)
    }

    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) {
        super.touchesEnded(touches, with: event)
        mira(touches) // en un gesto muy rápido lo último puede llegar aquí
        if state == .possible { state = .failed }
    }

    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) {
        super.touchesCancelled(touches, with: event)
        if state == .possible { state = .failed }
    }

    override func reset() {
        super.reset()
        dedo = nil
    }

    private func mira(_ touches: Set<UITouch>) {
        guard state == .possible, let dedo, touches.contains(dedo) else { return }
        let p = dedo.location(in: view), x = p.x - origen.x, y = abs(p.y - origen.y)
        if x > 70, x > y * 1.5 {
            state = .failed // ya está: así no se repite, y ningún otro gesto se entera
            alVolver?()
        } else if x < -12 || (y > 12 && y > x) {
            state = .failed // sube, baja o va hacia la izquierda: es de la página
        }
    }

    override func canPrevent(_ preventedGestureRecognizer: UIGestureRecognizer) -> Bool { false }
    override func canBePrevented(by preventingGestureRecognizer: UIGestureRecognizer) -> Bool { false }
    override func shouldRequireFailure(of otherGestureRecognizer: UIGestureRecognizer) -> Bool { false }
    override func shouldBeRequiredToFail(by otherGestureRecognizer: UIGestureRecognizer) -> Bool { false }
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
