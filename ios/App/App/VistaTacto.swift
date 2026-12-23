import Capacitor
import WebKit

/// Tacto de iPhone (23/12/2026): la vista de la app con el gesto de volver deslizando desde el
/// borde izquierdo, como en cualquier app de iPhone. Pieza reutilizable en las próximas apps.
class VistaTacto: CAPBridgeViewController {
    override func capacitorDidLoad() {
        webView?.allowsBackForwardNavigationGestures = true
        bridge?.registerPluginInstance(GestoVolverPlugin())
    }
}

/// Deja prender y apagar el gesto desde la app (se apaga mientras entrena y en el ingreso).
@objc(GestoVolverPlugin)
public class GestoVolverPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "GestoVolverPlugin"
    public let jsName = "GestoVolver"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "permitir", returnType: CAPPluginReturnPromise)
    ]

    @objc func permitir(_ call: CAPPluginCall) {
        let activo = call.getBool("activo") ?? true
        DispatchQueue.main.async {
            self.bridge?.webView?.allowsBackForwardNavigationGestures = activo
            call.resolve()
        }
    }
}
