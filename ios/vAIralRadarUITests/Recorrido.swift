import CoreLocation
import XCTest

/// Un paseo por la app en el WebKit de verdad. Busca las cosas por su nombre, como VoiceOver: los nombres están en app/textos.js.
/// Va con los datos que vienen dentro de la app y sin nada guardado de antes (argumento -pruebas).
final class Recorrido: XCTestCase {
    private var app: XCUIApplication!

    override func setUpWithError() throws {
        continueAfterFailure = false
    }

    // MARK: pruebas

    @MainActor func testLaPortadaEnsenaSitios() throws {
        abre()
        let hay = try espera(12, hasta: { () -> Bool? in try self.sitios().count >= 3 ? true : nil })
        foto("1 portada")
        XCTAssertNotNil(hay, "La portada no enseña al menos tres sitios")
        XCUIDevice.shared.orientation = .landscapeLeft
        XCTAssertTrue(control("Radar").waitForExistence(timeout: 10), "Con el móvil tumbado no está el menú")
        foto("1 portada con el móvil tumbado")
    }

    /// Lo que falló en el iPhone: las tarjetas de abajo del mapa tienen que pasar con el dedo
    @MainActor func testLasTarjetasDelMapaSeDeslizan() throws {
        abre()
        try eligeComer()
        toca("Mapa")
        guard let fila = try espera(20, hasta: { try self.fila() }) else { return XCTFail("El mapa no enseña ninguna tarjeta abajo") }
        RunLoop.current.run(until: Date().addingTimeInterval(2)) // el mapa termina de encajar
        // La app cuenta por dónde va la fila («3 de 103») a partir de lo que se ha deslizado de verdad, y la foto dice si se ve otra cosa.
        // Los marcos de VoiceOver no valen para esto: WebKit no los mueve cuando se desliza una fila de dentro de la página
        guard var van = try cuenta() else { return XCTFail("No se ve por qué tarjeta va") }
        XCTAssertEqual(van.0, 1, "La fila no empieza por la primera")
        var antes = recorte(fila)
        for vez in 1...6 {
            // Unas veces rápido y otras despacio, como lo haría una persona
            desliza(fila, derecha: false, rapido: vez % 2 == 1)
            guard let c = try espera(6, hasta: { () -> (Int, Int)? in try self.cuenta().flatMap { $0.0 > van.0 ? $0 : nil } }) else { return XCTFail("Al deslizar por vez \(vez) la tarjeta no cambia. Sigue en \(van)") }
            RunLoop.current.run(until: Date().addingTimeInterval(0.8))
            let ahora = recorte(fila)
            XCTAssertGreaterThan(distintos(antes, ahora), 0.02, "Al deslizar por vez \(vez) se ve la misma tarjeta")
            van = c
            antes = ahora
        }
        XCTAssertGreaterThanOrEqual(van.0, 7, "Seis veces deslizando y solo va por la \(van.0)")
        desliza(fila, derecha: true, rapido: true)
        XCTAssertNotNil(try espera(6, hasta: { try self.cuenta().flatMap { $0.0 < van.0 ? $0 : nil } }), "Al deslizar hacia la derecha no vuelve la anterior")
        foto("2 mapa, después de deslizar")
    }

    @MainActor func testLaFichaSeAbreYSeCierra() throws {
        abre()
        try eligeComer()
        let primero = try XCTUnwrap(try espera(12, hasta: { try self.sitios().first }), "La lista de Comer está vacía")
        sitio(primero).tap()
        let llegar = web.links.matching(NSPredicate(format: "label BEGINSWITH %@", "Cómo llegar")).firstMatch
        XCTAssertTrue(llegar.waitForExistence(timeout: 10), "La ficha no se abre")
        foto("3 ficha")
        toca("Cerrar")
        XCTAssertTrue(seVa(llegar), "La ficha no se cierra con su botón")
        // Y también deslizando desde el borde, como en cualquier app
        sitio(primero).tap()
        XCTAssertTrue(llegar.waitForExistence(timeout: 10), "La ficha no se abre la segunda vez")
        let borde = app.coordinate(withNormalizedOffset: CGVector(dx: 0.01, dy: 0.5)), lejos = app.coordinate(withNormalizedOffset: CGVector(dx: 0.8, dy: 0.5))
        borde.press(forDuration: 0.05, thenDragTo: lejos)
        XCTAssertTrue(seVa(llegar), "La ficha no se cierra al deslizar desde el borde")
        foto("3 lista después de volver")
    }

    @MainActor func testCompartirAbreLaHojaDelIPhone() throws {
        abre()
        try eligeComer()
        let primero = try XCTUnwrap(try espera(12, hasta: { try self.sitios().first }), "La lista de Comer está vacía")
        sitio(primero).tap()
        let boton = control("Compartir")
        XCTAssertTrue(boton.waitForExistence(timeout: 10), "La ficha no tiene el botón de compartir")
        boton.tap()
        let tapado = try espera(10, hasta: { () -> Bool? in self.app.otherElements["ActivityListView"].exists || !boton.isHittable ? true : nil })
        foto("4 compartir")
        XCTAssertNotNil(tapado, "No sale la hoja de compartir")
    }

    @MainActor func testLasCincoPestanas() throws {
        abre()
        var antes = try textos()
        for nombre in ["Únicos", "Hablar", "Ruta", "Jugar", "Radar"] {
            toca(nombre)
            let cambio = try espera(12, hasta: { () -> [String]? in
                let t = try self.textos()
                return t.isEmpty || t == antes ? nil : t
            })
            foto("5 pestaña \(nombre)")
            guard let ahora = cambio else { return XCTFail("La pestaña \(nombre) no cambia la pantalla") }
            antes = ahora
        }
        XCTAssertTrue(control("Buscar un sitio o una cosa").waitForExistence(timeout: 10), "La pestaña Radar no vuelve a la portada")
    }

    @MainActor func testCambiaElIdioma() throws {
        abre()
        let menu = web.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Ciudad e idioma")).firstMatch
        if menu.exists {
            menu.tap()
            toca("Hrvatski")
        } else {
            toca("HR")
        }
        XCTAssertTrue(control("Tražite mjesto ili stvar").waitForExistence(timeout: 30), "La app no pasa al croata")
        foto("6 en croata")
    }

    /// Una sola pregunta, la del iPhone, y las distancias salen de donde estáis
    @MainActor func testLaUbicacionPreguntaUnaVez() throws {
        XCUIDevice.shared.location = XCUILocation(location: CLLocation(latitude: 40.4155, longitude: -3.6845))
        XCUIApplication().resetAuthorizationStatus(for: .location)
        abre()
        toca("Mi ubicación")
        let sistema = XCUIApplication(bundleIdentifier: "com.apple.springboard"), pregunta = sistema.alerts.firstMatch
        XCTAssertTrue(pregunta.waitForExistence(timeout: 15), "No sale la pregunta de la ubicación")
        foto("7 pregunta de la ubicación")
        // El simulador habla inglés aunque la app se abra en español
        let si = pregunta.buttons.matching(NSPredicate(format: "label BEGINSWITH[c] 'Allow While' OR label CONTAINS[c] 'usarse' OR label CONTAINS[c] 'se use'")).firstMatch
        if si.exists { si.tap() } else { pregunta.buttons.element(boundBy: max(0, pregunta.buttons.count - 2)).tap() }
        let cerca = web.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", "Cerca de vosotros")).firstMatch
        XCTAssertTrue(cerca.waitForExistence(timeout: 25), "La ubicación no llega a la página")
        XCTAssertFalse(pregunta.exists, "Ha salido una segunda pregunta del sistema")
        XCTAssertFalse(app.alerts.firstMatch.exists, "Ha salido una segunda pregunta dentro de la app")
        foto("7 con la ubicación")
    }

    /// Los créditos y la privacidad van dentro de la app, y desde los dos se vuelve al radar
    @MainActor func testLosCreditosSeLeenDentro() throws {
        for (nombre, volver) in [("Créditos", "Volver al radar"), ("Privacidad", "Volver al radar")] {
            abre()
            toca("Vuestros datos")
            toca(nombre)
            let vuelta = control(volver)
            XCTAssertTrue(vuelta.waitForExistence(timeout: 20), "«\(nombre)» no se abre dentro de la app")
            foto("8 \(nombre)")
            vuelta.tap()
            XCTAssertTrue(control("Buscar un sitio o una cosa").waitForExistence(timeout: 30), "Desde «\(nombre)» no se vuelve al radar")
        }
    }

    // MARK: ayudas

    @MainActor private var web: XCUIElement { app.webViews.firstMatch }

    @MainActor private func abre() {
        XCUIDevice.shared.orientation = .portrait
        app = XCUIApplication()
        app.launchArguments = ["-pruebas", "-AppleLanguages", "(es)", "-AppleLocale", "es_ES"]
        app.launch()
        if !control("Buscar un sitio o una cosa").waitForExistence(timeout: 90) {
            foto("0 no ha arrancado")
            XCTFail("La portada no ha cargado")
        }
    }

    /// Un botón o un enlace por su nombre exacto. Los botones que se quedan pulsados, WebKit los cuenta como interruptores
    @MainActor private func control(_ nombre: String) -> XCUIElement {
        let tipos: [XCUIElement.ElementType] = [.button, .switch, .toggle, .checkBox, .tab, .link]
        let p = NSPredicate(format: "label == %@ AND elementType IN %@", argumentArray: [nombre, tipos.map { NSNumber(value: $0.rawValue) }])
        return web.descendants(matching: .any).matching(p).firstMatch
    }

    @MainActor private func toca(_ nombre: String) {
        let e = control(nombre)
        if !e.waitForExistence(timeout: 20) {
            foto("falta \(nombre)")
            XCTFail("No está el botón «\(nombre)»")
        }
        e.tap()
    }

    /// La lista de sitios para comer. «Mapa» solo está en esa pantalla: hasta que sale, lo que se ve es aún la portada.
    /// El botón se llama «Comer», y desde las cinco de la tarde en Madrid, «Cenar»: la prueba vale a cualquier hora
    @MainActor private func eligeComer() throws {
        let nombre = try espera(20, hasta: { () -> String? in ["Comer", "Cenar"].first { self.control($0).exists } })
        toca(nombre ?? "Comer")
        XCTAssertTrue(control("Mapa").waitForExistence(timeout: 20), "«\(nombre ?? "Comer")» no abre la lista")
    }

    /// El botón de un sitio. El nombre entero puede pasar de 128 letras, así que no vale buttons["..."]
    @MainActor private func sitio(_ nombre: String) -> XCUIElement {
        web.buttons.matching(NSPredicate(format: "label == %@", nombre)).firstMatch
    }

    /// Desliza sobre un trozo de la pantalla, no sobre un elemento
    @MainActor private func desliza(_ r: CGRect, derecha: Bool, rapido: Bool) {
        let p = app.frame
        let a = app.coordinate(withNormalizedOffset: CGVector(dx: 0.8, dy: r.midY / p.height)), b = app.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: r.midY / p.height))
        (derecha ? b : a).press(forDuration: 0.05, thenDragTo: derecha ? a : b, withVelocity: rapido ? .fast : .slow, thenHoldForDuration: rapido ? 0 : 0.1)
    }

    /// El trozo de pantalla de la fila de tarjetas, donde sale la primera
    @MainActor private func fila() throws -> CGRect? {
        let p = app.frame
        for s in try todo() where s.elementType == .button && s.label.contains("min a pie") {
            if s.frame.minX >= 0, s.frame.minX < p.width / 2, s.frame.midY > p.midY { return CGRect(x: 0, y: s.frame.minY, width: p.width, height: s.frame.height) }
        }
        return nil
    }

    /// «3 de 103»: por cuál va y cuántas hay
    @MainActor private func cuenta() throws -> (Int, Int)? {
        for s in try todo() {
            let n = s.label.components(separatedBy: " de ").compactMap { Int($0) }
            if n.count == 2, s.label == "\(n[0]) de \(n[1])" { return (n[0], n[1]) }
        }
        return nil
    }

    /// Los puntos de un trozo de la pantalla, en gris y en pequeño
    @MainActor private func recorte(_ r: CGRect) -> [UInt8] {
        let foto = app.screenshot().image, k = foto.scale, w = 120, h = 40
        guard let c = foto.cgImage?.cropping(to: CGRect(x: r.minX * k, y: r.minY * k, width: r.width * k, height: r.height * k)) else { return [] }
        var puntos = [UInt8](repeating: 0, count: w * h)
        puntos.withUnsafeMutableBytes { b in
            let t = CGContext(data: b.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue)
            t?.draw(c, in: CGRect(x: 0, y: 0, width: w, height: h))
        }
        return puntos
    }

    /// Qué parte de los puntos ha cambiado, de 0 a 1
    private func distintos(_ a: [UInt8], _ b: [UInt8]) -> Double {
        guard a.count == b.count, !a.isEmpty else { return 0 }
        return Double(zip(a, b).filter { abs(Int($0) - Int($1)) > 40 }.count) / Double(a.count)
    }

    /// Una foto de lo que hay en la página, de una sola vez: es mucho más rápido que preguntar elemento por elemento
    @MainActor private func todo() throws -> [any XCUIElementSnapshot] {
        var salen: [any XCUIElementSnapshot] = [], faltan: [any XCUIElementSnapshot] = [try web.snapshot()]
        while let s = faltan.popLast() {
            salen.append(s)
            faltan.append(contentsOf: s.children.reversed())
        }
        return salen
    }

    /// Los sitios de la pantalla, por su nombre completo. Los de cerca dicen siempre cuántos minutos hay a pie
    @MainActor private func sitios() throws -> [String] {
        try todo().filter { $0.elementType == .button && $0.label.contains("min a pie") }.map { $0.label }
    }

    @MainActor private func textos() throws -> [String] {
        let pantalla = app.frame
        var salen: [String] = []
        for s in try todo() where s.elementType == .staticText || s.elementType == .button {
            if !s.label.isEmpty, pantalla.intersects(s.frame) { salen.append(s.label) }
        }
        return Array(salen.prefix(25))
    }

    /// Mira por lo menos cuatro veces. En una máquina lenta, leer la pantalla una sola vez puede tardar más que el plazo entero
    @MainActor private func espera<T>(_ segundos: TimeInterval, hasta algo: () throws -> T?) throws -> T? {
        let fin = Date().addingTimeInterval(segundos)
        var veces = 0
        repeat {
            if let r = try algo() { return r }
            veces += 1
            RunLoop.current.run(until: Date().addingTimeInterval(veces < 4 ? 1 : 0.3))
        } while Date() < fin || veces < 4
        return nil
    }

    @MainActor private func seVa(_ e: XCUIElement) -> Bool {
        let fin = Date().addingTimeInterval(8)
        var veces = 0
        while Date() < fin || veces < 4 {
            if !e.exists || !e.isHittable { return true }
            veces += 1
            RunLoop.current.run(until: Date().addingTimeInterval(veces < 4 ? 1 : 0.3))
        }
        return false
    }

    @MainActor private func foto(_ nombre: String) {
        let a = XCTAttachment(screenshot: app.screenshot())
        a.name = nombre
        a.lifetime = .keepAlways
        add(a)
    }
}
