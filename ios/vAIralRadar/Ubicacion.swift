import CoreLocation

/// La ubicación del iPhone para la página. Solo con la app abierta y con una sola pregunta de permiso.
/// Contesta con { lat, lon, pre, rum, vel, t } o con { error: 1 sin permiso, 2 no se sabe, 3 tarda demasiado }.
@MainActor
final class Ubicacion: NSObject, CLLocationManagerDelegate {
    typealias Respuesta = @MainActor ([String: Any]) -> Void

    private struct Peticion {
        let edad: TimeInterval
        let plazo: TimeInterval
        let responde: Respuesta
        var reloj: Task<Void, Never>?
    }

    var alMoverse: Respuesta?
    private let gestor = CLLocationManager()
    private var peticiones: [Int: Peticion] = [:]
    private var ultima = 0
    private var siguiendo = false

    override init() {
        super.init()
        gestor.desiredAccuracy = kCLLocationAccuracyBest
        gestor.delegate = self
    }

    /// Los mismos nombres que usa navigator.permissions
    var permiso: String {
        switch gestor.authorizationStatus {
        case .authorizedAlways, .authorizedWhenInUse: return "granted"
        case .notDetermined: return "prompt"
        default: return "denied"
        }
    }

    func pide(edad: TimeInterval, plazo: TimeInterval, _ responde: @escaping Respuesta) {
        if permiso == "granted", edad > 0, let u = gestor.location, u.horizontalAccuracy >= 0, Self.vejez(u) <= edad {
            return responde(Self.datos(u))
        }
        ultima += 1
        peticiones[ultima] = Peticion(edad: edad, plazo: plazo, responde: responde, reloj: nil)
        empieza()
    }

    func sigue(_ si: Bool) {
        siguiendo = si
        if si { empieza() } else { descansa() }
    }

    /// La página se va a cargar otra vez: lo que pidió la anterior ya no vale
    func olvida() {
        siguiendo = false
        fallan(2)
        descansa()
    }

    // MARK: por dentro

    private func empieza() {
        switch permiso {
        case "prompt": gestor.requestWhenInUseAuthorization()
        case "granted":
            gestor.startUpdatingLocation()
            // El tiempo cuenta desde que hay permiso, no mientras se lee la pregunta
            for (n, p) in peticiones where p.reloj == nil {
                peticiones[n]?.reloj = Task { [weak self] in
                    try? await Task.sleep(nanoseconds: UInt64(min(max(p.plazo, 1), 60) * 1_000_000_000))
                    guard !Task.isCancelled, let self else { return }
                    if let u = self.gestor.location, u.horizontalAccuracy >= 0, Self.vejez(u) < 120 { self.contesta(n, Self.datos(u)) } else { self.contesta(n, ["error": 3]) }
                    self.descansa()
                }
            }
        default:
            fallan(1)
            if siguiendo { alMoverse?(["error": 1]) }
        }
    }

    private func descansa() {
        if peticiones.isEmpty && !siguiendo { gestor.stopUpdatingLocation() }
    }

    private func contesta(_ n: Int, _ datos: [String: Any]) {
        guard let p = peticiones.removeValue(forKey: n) else { return }
        p.reloj?.cancel()
        p.responde(datos)
    }

    private func fallan(_ codigo: Int) {
        for n in Array(peticiones.keys) { contesta(n, ["error": codigo]) }
    }

    private func llega(_ u: CLLocation) {
        guard u.horizontalAccuracy >= 0 else { return }
        let vejez = Self.vejez(u) // la primera puede ser de hace rato
        for (n, p) in peticiones where vejez <= max(p.edad, 10) { contesta(n, Self.datos(u)) }
        if siguiendo, vejez <= 10 { alMoverse?(Self.datos(u)) }
        descansa()
    }

    private func falla(_ codigo: CLError.Code?) {
        if codigo == .locationUnknown { return } // sigue buscando
        let n = codigo == .denied ? 1 : 2
        fallan(n)
        if siguiendo { alMoverse?(["error": n]) }
        descansa()
    }

    private func cambiaElPermiso() {
        if permiso != "prompt", siguiendo || !peticiones.isEmpty { empieza() }
    }

    private static func vejez(_ u: CLLocation) -> TimeInterval { -u.timestamp.timeIntervalSinceNow }

    private static func datos(_ u: CLLocation) -> [String: Any] {
        let rumbo: Any = u.course >= 0 ? u.course : NSNull()
        let velocidad: Any = u.speed >= 0 ? u.speed : NSNull()
        return ["lat": u.coordinate.latitude, "lon": u.coordinate.longitude, "pre": u.horizontalAccuracy, "rum": rumbo, "vel": velocidad, "t": (u.timestamp.timeIntervalSince1970 * 1000).rounded()]
    }

    // MARK: CLLocationManagerDelegate. El gestor nace en el hilo principal, así que avisa en el hilo principal

    nonisolated func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        MainActor.assumeIsolated { cambiaElPermiso() }
    }

    nonisolated func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let u = locations.last else { return }
        MainActor.assumeIsolated { llega(u) }
    }

    nonisolated func locationManager(_ manager: CLLocationManager, didFailWithError error: any Error) {
        let codigo = (error as? CLError)?.code
        MainActor.assumeIsolated { falla(codigo) }
    }
}
