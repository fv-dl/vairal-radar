import Foundation

/// La cita que hace la página para el calendario (.ics), leída para abrirla en el editor del iPhone.
struct Cita {
    let titulo: String
    let lugar: String
    let notas: String
    let empieza: Date
    let acaba: Date

    init?(ics: String) {
        let seguido = ics.replacingOccurrences(of: "\r\n", with: "\n").replacingOccurrences(of: "\n ", with: "") // una línea larga puede venir partida
        var campos: [String: String] = [:]
        for linea in seguido.components(separatedBy: "\n") {
            guard let dos = linea.firstIndex(of: ":") else { continue }
            let clave = String(linea[..<dos].prefix { $0 != ";" })
            if campos[clave] == nil { campos[clave] = String(linea[linea.index(after: dos)...]) } // el aviso repite DESCRIPTION: vale la primera
        }
        let reloj = DateFormatter()
        reloj.locale = Locale(identifier: "en_US_POSIX")
        reloj.timeZone = TimeZone(identifier: "UTC")
        reloj.dateFormat = "yyyyMMdd'T'HHmmss'Z'"
        guard let nombre = campos["SUMMARY"], let a = campos["DTSTART"].flatMap(reloj.date(from:)), let b = campos["DTEND"].flatMap(reloj.date(from:)) else { return nil }
        titulo = Self.limpia(nombre)
        lugar = Self.limpia(campos["LOCATION"] ?? "")
        notas = Direcciones.haciaFuera(Self.limpia(campos["DESCRIPTION"] ?? ""))
        empieza = a
        acaba = b
    }

    /// Quita las barras que pone el formato delante de comas, puntos y comas y saltos de línea
    private static func limpia(_ texto: String) -> String {
        var r = "", barra = false
        for c in texto {
            if barra {
                r.append(c == "n" || c == "N" ? "\n" : c)
                barra = false
            } else if c == "\\" {
                barra = true
            } else {
                r.append(c)
            }
        }
        return r
    }
}
