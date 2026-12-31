import SwiftUI
import WebKit

@main
struct VairalRadarApp: App {
    var body: some Scene {
        WindowGroup { Pantalla() }
    }
}

/// La web ocupa toda la pantalla menos la franja de la hora, que es azul como su cabecera.
/// Encima, mientras carga, sigue la misma portada con la que arranca el iPhone.
struct Pantalla: View {
    @StateObject private var navegador = Navegador()

    var body: some View {
        ZStack {
            Color("Cielo").ignoresSafeArea()
            VistaWeb(web: navegador.web)
                .ignoresSafeArea(.container, edges: .bottom)
                .ignoresSafeArea(.keyboard)
            if !navegador.lista {
                Color("Cielo")
                    .overlay(Image("Logo"))
                    .ignoresSafeArea()
                    .accessibilityHidden(true)
                    .allowsHitTesting(false) // mientras se va, un toque ya es para la página
                    .transition(.opacity)
            }
        }
        .animation(.easeOut(duration: 0.25), value: navegador.lista)
    }
}

struct VistaWeb: UIViewRepresentable {
    let web: WKWebView

    func makeUIView(context: Context) -> WKWebView { web }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

/// Cosas que solo existen en las compilaciones de prueba. En la app publicada no hacen nada.
enum Pruebas {
    #if DEBUG
    static let activas = ProcessInfo.processInfo.arguments.contains("-pruebas")
    #else
    static let activas = false
    #endif
}
