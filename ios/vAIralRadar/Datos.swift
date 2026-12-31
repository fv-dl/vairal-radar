import Foundation

/// Los sitios se ponen al día sin actualizar la app: primero la copia pública, luego la última que se guardó y, si no, la que vino con la app.
/// Solo son datos. Cada archivo se mira antes de usarlo y el código no se baja nunca.
actor Datos {
    private static let publica = URL(string: Direcciones.publica + "datos/")!
    private let rapida = Datos.sesion(segundos: 4), tranquila = Datos.sesion(segundos: 90)
    private let carpeta: URL
    private var enCamino = Set<String>()

    /// Cada versión de la app empieza con su carpeta vacía: así una copia vieja no tapa a la que trae la app nueva.
    init() {
        let disco = FileManager.default, info = Bundle.main.infoDictionary ?? [:]
        let version = ["CFBundleShortVersionString", "CFBundleVersion"].map { info[$0] as? String ?? "" }.joined(separator: "-")
        var base = disco.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("datos", isDirectory: true)
        carpeta = base.appendingPathComponent(version, isDirectory: true)
        guard !disco.fileExists(atPath: carpeta.path) else { return }
        try? disco.removeItem(at: base)
        try? disco.createDirectory(at: carpeta, withIntermediateDirectories: true)
        var valores = URLResourceValues()
        valores.isExcludedFromBackup = true
        try? base.setResourceValues(valores)
    }

    func lee(_ nombre: String, deLaApp archivo: URL) async -> Data? {
        guard let propia = try? Data(contentsOf: archivo) else { return nil }
        if Pruebas.activas { return propia }
        if let nueva = await baja(nombre, con: rapida, como: propia) { return nueva }
        // Con poca cobertura no se espera: se abre con lo que hay y se sigue bajando para la próxima vez
        if enCamino.insert(nombre).inserted {
            Task {
                _ = await self.baja(nombre, con: self.tranquila, como: propia)
                self.enCamino.remove(nombre)
            }
        }
        return (try? Data(contentsOf: carpeta.appendingPathComponent(nombre))) ?? propia
    }

    private func baja(_ nombre: String, con sesion: URLSession, como propia: Data) async -> Data? {
        let destino = carpeta.appendingPathComponent(nombre), marca = destino.appendingPathExtension("etag")
        let copia = try? Data(contentsOf: destino)
        var peticion = URLRequest(url: Self.publica.appendingPathComponent(nombre))
        if copia != nil, let etiqueta = try? String(contentsOf: marca, encoding: .utf8) {
            peticion.setValue(etiqueta, forHTTPHeaderField: "If-None-Match")
        }
        guard let (datos, respuesta) = try? await sesion.data(for: peticion),
              let http = respuesta as? HTTPURLResponse, http.url?.host == Self.publica.host else { return nil }
        if http.statusCode == 304 { return copia }
        guard http.statusCode == 200, Self.vale(datos, como: propia) else { return nil }
        try? FileManager.default.removeItem(at: marca)
        do {
            try datos.write(to: destino, options: .atomic)
            try http.value(forHTTPHeaderField: "ETag")?.write(to: marca, atomically: true, encoding: .utf8)
        } catch {}
        return datos
    }

    /// Vale si es JSON, tiene un tamaño normal, no es más antiguo y están las mismas partes que en la copia de la app.
    private static func vale(_ datos: Data, como propia: Data) -> Bool {
        let minimo = propia.count > 100_000 ? propia.count / 2 : 2
        guard datos.count >= minimo, datos.count < 20_000_000,
              let nueva = try? JSONSerialization.jsonObject(with: datos),
              let vieja = try? JSONSerialization.jsonObject(with: propia) else { return false }
        if let n = nueva as? [String: Any], let v = vieja as? [String: Any] {
            if let fecha = n["actualizado"] as? String, let anterior = v["actualizado"] as? String, fecha < anterior { return false }
            // Con muchas claves es una lista por identificador, y ahí es normal que alguno se vaya
            let faltan = Set(v.keys).subtracting(n.keys).count
            return v.count > 20 ? faltan * 2 < v.count : faltan == 0
        }
        return nueva is [Any] && vieja is [Any]
    }

    private static func sesion(segundos: TimeInterval) -> URLSession {
        let c = URLSessionConfiguration.ephemeral
        c.timeoutIntervalForRequest = segundos
        c.timeoutIntervalForResource = segundos
        c.requestCachePolicy = .reloadIgnoringLocalCacheData
        c.urlCache = nil
        c.httpShouldSetCookies = false
        c.httpCookieAcceptPolicy = .never
        return URLSession(configuration: c)
    }
}
