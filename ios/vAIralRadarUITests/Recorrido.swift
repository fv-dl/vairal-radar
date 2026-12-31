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
        eligeComer()
        toca("Mapa")
        let primera = try espera(12, hasta: { try self.tarjeta() })
        foto("2 mapa, primera tarjeta")
        guard var actual = primera else { return XCTFail("El mapa no enseña ninguna tarjeta abajo") }
        XCTAssertTrue(sitio(actual).isHittable, "La primera tarjeta no se puede tocar: \(actual)")
        var vistas = [actual]
        for vez in 1...6 {
            // Unas veces rápido y otras despacio, como lo haría una persona
            if vez % 2 == 1 { sitio(actual).swipeLeft() } else { arrastra(sitio(actual)) }
            let antes = actual
            let cambio = try espera(5, hasta: { () -> String? in
                let t = try self.tarjeta()
                return t == antes ? nil : t
            })
            foto("2 mapa, después de deslizar \(vez)")
            guard let nueva = cambio else { return XCTFail("Al deslizar por vez \(vez) la tarjeta no cambia. Sigue: \(antes)") }
            XCTAssertTrue(sitio(nueva).isHittable, "La tarjeta nueva no se puede tocar: \(nueva)")
            XCTAssertFalse(sitio(antes).isHittable, "La tarjeta anterior sigue en medio: \(antes)")
            XCTAssertFalse(vistas.contains(nueva), "Ha vuelto a salir una tarjeta que ya había pasado: \(nueva)")
            vistas.append(nueva)
            actual = nueva
        }
        sitio(actual).swipeRight()
        let atras = try espera(5, hasta: { () -> String? in
            let t = try self.tarjeta()
            return t == actual ? nil : t
        })
        XCTAssertEqual(atras, vistas[vistas.count - 2], "Al deslizar hacia la derecha no vuelve la tarjeta anterior")
    }

    @MainActor func testLaFichaSeAbreYSeCierra() throws {
        abre()
        eligeComer()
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
        let borde = app.coordinate(withNormalizedOffset: CGVector(dx: 0.005, dy: 0.5)), lejos = app.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.5))
        borde.press(forDuration: 0.05, thenDragTo: lejos)
        XCTAssertTrue(seVa(llegar), "La ficha no se cierra al deslizar desde el borde")
        foto("3 lista después de volver")
    }

    @MainActor func testCompartirAbreLaHojaDelIPhone() throws {
        abre()
        eligeComer()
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

    /// La lista de sitios para comer. «Mapa» solo está en esa pantalla: hasta que sale, lo que se ve es aún la portada
    @MainActor private func eligeComer() {
        toca("Comer")
        XCTAssertTrue(control("Mapa").waitForExistence(timeout: 20), "«Comer» no abre la lista")
    }

    /// El botón de un sitio. El nombre entero puede pasar de 128 letras, así que no vale buttons["..."]
    @MainActor private func sitio(_ nombre: String) -> XCUIElement {
        web.buttons.matching(NSPredicate(format: "label == %@", nombre)).firstMatch
    }

    @MainActor private func arrastra(_ e: XCUIElement) {
        let desde = e.coordinate(withNormalizedOffset: CGVector(dx: 0.85, dy: 0.5)), hasta = e.coordinate(withNormalizedOffset: CGVector(dx: 0.05, dy: 0.45))
        desde.press(forDuration: 0.05, thenDragTo: hasta)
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

    /// La tarjeta que se ve abajo en el mapa: la que empieza en el lado izquierdo de la pantalla
    @MainActor private func tarjeta() throws -> String? {
        let pantalla = app.frame
        let abajo = CGRect(x: -4, y: pantalla.midY, width: pantalla.width / 2, height: pantalla.height / 2)
        for s in try todo() where s.elementType == .button && s.label.contains("min a pie") {
            if abajo.contains(CGPoint(x: s.frame.minX, y: s.frame.midY)) { return s.label }
        }
        return nil
    }

    @MainActor private func textos() throws -> [String] {
        let pantalla = app.frame
        var salen: [String] = []
        for s in try todo() where s.elementType == .staticText || s.elementType == .button {
            if !s.label.isEmpty, pantalla.intersects(s.frame) { salen.append(s.label) }
        }
        return Array(salen.prefix(25))
    }

    @MainActor private func espera<T>(_ segundos: TimeInterval, hasta algo: () throws -> T?) throws -> T? {
        let fin = Date().addingTimeInterval(segundos)
        repeat {
            if let r = try algo() { return r }
            RunLoop.current.run(until: Date().addingTimeInterval(0.3))
        } while Date() < fin
        return nil
    }

    @MainActor private func seVa(_ e: XCUIElement) -> Bool {
        let fin = Date().addingTimeInterval(8)
        while Date() < fin {
            if !e.exists || !e.isHittable { return true }
            RunLoop.current.run(until: Date().addingTimeInterval(0.3))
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
