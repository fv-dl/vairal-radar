import WebKit

/// Las direcciones de dentro de la app y las públicas, que son las que se pueden mandar a otra persona.
enum Direcciones {
    static let esquema = "vairal", anfitrion = "app"
    static let dentro = "vairal://app/", publica = "https://fv-dl.github.io/vairal-radar/"

    /// Cambia la dirección de dentro por la pública, también cuando va escrita dentro de otro enlace.
    static func haciaFuera(_ texto: String) -> String {
        let normales = CharacterSet(charactersIn: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_.!~*'()")
        let cifra = { (x: String) -> String in x.addingPercentEncoding(withAllowedCharacters: normales) ?? x }
        return texto.replacingOccurrences(of: dentro, with: publica).replacingOccurrences(of: cifra(dentro), with: cifra(publica))
    }
}

/// Sirve en vairal://app/ los archivos de la carpeta "web" de la app. El código sale siempre de la app, nunca de internet.
@MainActor
final class ServidorWeb: NSObject, WKURLSchemeHandler {
    private static let tipos = [
        "html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "mjs": "text/javascript; charset=utf-8",
        "css": "text/css; charset=utf-8", "json": "application/json; charset=utf-8", "webmanifest": "application/manifest+json; charset=utf-8",
        "txt": "text/plain; charset=utf-8", "svg": "image/svg+xml", "png": "image/png", "jpg": "image/jpeg", "webp": "image/webp",
        "woff2": "font/woff2", "mp3": "audio/mpeg", "m4a": "audio/mp4",
    ]

    private let raiz = Bundle.main.bundleURL.appendingPathComponent("web", isDirectory: true)
    private let datos = Datos()
    private var vivas = Set<ObjectIdentifier>()

    func webView(_ webView: WKWebView, start urlSchemeTask: any WKURLSchemeTask) {
        let clave = ObjectIdentifier(urlSchemeTask)
        vivas.insert(clave)
        Task {
            let (cabecera, cuerpo) = await respuesta(a: urlSchemeTask.request)
            // Si la página ya no lo quiere, contestar cerraría la app
            guard vivas.remove(clave) != nil else { return }
            urlSchemeTask.didReceive(cabecera)
            urlSchemeTask.didReceive(cuerpo)
            urlSchemeTask.didFinish()
        }
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: any WKURLSchemeTask) {
        vivas.remove(ObjectIdentifier(urlSchemeTask))
    }

    private func respuesta(a peticion: URLRequest) async -> (URLResponse, Data) {
        let url = peticion.url ?? URL(string: Direcciones.dentro)!
        guard let ruta = Self.ruta(de: url) else { return Self.con(404, url, "text/plain", Data()) }
        let archivo = raiz.appendingPathComponent(ruta), trozos = ruta.split(separator: "/")
        let leido: Data?
        // Lo de la IA va siempre con la versión de la app: sus dos archivos tienen que ser de la misma semana
        if trozos.count == 2, trozos[0] == "datos", archivo.pathExtension == "json", !trozos[1].hasPrefix("ia-") {
            leido = await datos.lee(String(trozos[1]), deLaApp: archivo)
        } else {
            leido = await Task.detached(priority: .userInitiated) { try? Data(contentsOf: archivo) }.value
        }
        guard let cuerpo = leido else { return Self.con(404, url, "text/plain", Data()) }
        return Self.con(200, url, Self.tipos[archivo.pathExtension.lowercased()] ?? "application/octet-stream", cuerpo)
    }

    /// El archivo que toca, sin la barra del principio. Lo que va detrás de ? o # no cuenta. Nada con puntos delante, así que no se puede salir de la carpeta.
    static func ruta(de url: URL) -> String? {
        guard url.scheme == Direcciones.esquema, url.host == Direcciones.anfitrion else { return nil }
        let trozos = url.path.split(separator: "/")
        if trozos.isEmpty { return "index.html" }
        guard trozos.allSatisfy({ !$0.hasPrefix(".") && !$0.contains("\\") && !$0.contains("\0") }) else { return nil }
        return trozos.joined(separator: "/")
    }

    private static func con(_ estado: Int, _ url: URL, _ tipo: String, _ cuerpo: Data) -> (URLResponse, Data) {
        let cabeceras = ["Content-Type": tipo, "Content-Length": String(cuerpo.count), "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff"]
        let r = HTTPURLResponse(url: url, statusCode: estado, httpVersion: "HTTP/1.1", headerFields: cabeceras)
        return (r ?? URLResponse(url: url, mimeType: "text/plain", expectedContentLength: cuerpo.count, textEncodingName: nil), cuerpo)
    }
}
