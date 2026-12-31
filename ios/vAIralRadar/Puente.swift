import AudioToolbox
import UIKit
import WebKit

/// Lo que la página puede pedir al iPhone. La otra mitad está en puente.js.
@MainActor
final class Puente: NSObject, WKScriptMessageHandlerWithReply {
    let ubicacion = Ubicacion()
    var alVerse: (() -> Void)?

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping @MainActor @Sendable (Any?, String?) -> Void) {
        // Solo la página de la app. Ni el reproductor de TikTok ni nada que venga de fuera
        let origen = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame, origen.protocol == Direcciones.esquema, origen.host == Direcciones.anfitrion,
              let d = message.body as? [String: Any], let que = d["que"] as? String else { return replyHandler(nil, "no") }
        let numero = { (clave: String) -> Double in (d[clave] as? NSNumber)?.doubleValue ?? 0 }
        switch que {
        case "lista":
            alVerse?()
            replyHandler(true, nil)
        case "permiso":
            replyHandler(ubicacion.permiso, nil)
        case "ubicacion":
            ubicacion.pide(edad: numero("edad") / 1000, plazo: numero("plazo") / 1000) { replyHandler($0, nil) }
        case "sigue":
            ubicacion.sigue(d["si"] as? Bool ?? false)
            replyHandler(true, nil)
        case "vibra":
            vibra(numero("ms"))
            replyHandler(true, nil)
        default:
            replyHandler(nil, "no")
        }
    }

    /// Un toque suave para lo pequeño y la vibración de llamada para lo que hay que notar con el móvil en el bolsillo
    private func vibra(_ ms: Double) {
        if ms >= 300 {
            AudioServicesPlaySystemSound(kSystemSoundID_Vibrate)
        } else if ms >= 60 {
            UINotificationFeedbackGenerator().notificationOccurred(.success)
        } else if ms > 0 {
            UIImpactFeedbackGenerator(style: .light).impactOccurred()
        }
    }
}
