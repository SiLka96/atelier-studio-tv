import SwiftUI

enum AtelierScene: String, CaseIterable, Identifiable {
    case backdrop = "Backdrop"
    case lightSweep = "Light Sweep"
    case fillLight = "Fill Light"
    case windowGobos = "Window & Gobos"
    case vfxKey = "VFX Key"
    case ambient = "Ambient"
    case calibrate = "Calibrate"

    var id: String { rawValue }

    var isPro: Bool {
        self == .windowGobos
    }

    var systemImage: String {
        switch self {
        case .backdrop: return "paintpalette"
        case .lightSweep: return "sun.max"
        case .fillLight: return "lightbulb"
        case .windowGobos: return "square.grid.2x2"
        case .vfxKey: return "camera.filters"
        case .ambient: return "clock"
        case .calibrate: return "slider.horizontal.3"
        }
    }
}

enum VFXKeyMode: String, CaseIterable, Identifiable {
    case green = "Green"
    case blue = "Blue"
    case grey18 = "18% Grey"

    var id: String { rawValue }
}

final class StudioState: ObservableObject {
    @Published var scene: AtelierScene = .backdrop
    @Published var brightness: Double = 1.0
    @Published var kelvin: Double = 5600
    @Published var vfxMode: VFXKeyMode = .green
    @Published var showTrackingMarkers: Bool = true
    @Published var sweepSpeed: Double = 0.25
    @Published var showDock: Bool = true

    func applyRemoteUpdate(_ dict: [String: Any]) {
        if let rawScene = dict["scene"] as? String {
            switch rawScene.lowercased() {
            case "backdrop": scene = .backdrop
            case "lightsweep", "light-sweep", "light_sweep": scene = .lightSweep
            case "filllight", "fill-light", "fill_light": scene = .fillLight
            case "windowgobos", "window-gobos", "gobos": scene = .windowGobos
            case "vfxkey", "vfx-key", "vfx": scene = .vfxKey
            case "ambient": scene = .ambient
            case "calibrate": scene = .calibrate
            default: break
            }
        }
        if let b = dict["brightness"] as? Double {
            brightness = min(max(b, 0.1), 1.0)
        }
        if let k = dict["kelvin"] as? Double {
            kelvin = min(max(k, 2700), 7500)
        }
        if let markers = dict["showTrackingMarkers"] as? Bool {
            showTrackingMarkers = markers
        }
        if let vfx = dict["vfxMode"] as? String {
            switch vfx.lowercased() {
            case "green": vfxMode = .green
            case "blue": vfxMode = .blue
            case "grey", "gray", "grey18": vfxMode = .grey18
            default: break
            }
        }
    }

    func snapshotJSON() -> [String: Any] {
        [
            "scene": scene.rawValue,
            "brightness": brightness,
            "kelvin": kelvin,
            "vfxMode": vfxMode.rawValue,
            "showTrackingMarkers": showTrackingMarkers,
            "version": "2.1.0"
        ]
    }
}

@main
struct AtelierTVApp: App {
    @StateObject private var studioState = StudioState()
    @StateObject private var storeKit = StoreKitManager()
    @StateObject private var remoteServer = LocalRemoteServer()

    var body: some Scene {
        WindowGroup {
            AtelierRootView()
                .environmentObject(studioState)
                .environmentObject(storeKit)
                .environmentObject(remoteServer)
                .preferredColorScheme(.light)
                .onAppear {
                    remoteServer.onStateUpdate = { payload in
                        Task { @MainActor in
                            studioState.applyRemoteUpdate(payload)
                        }
                    }
                    remoteServer.stateProvider = {
                        studioState.snapshotJSON()
                    }
                    remoteServer.start()
                    Task {
                        await storeKit.loadProducts()
                        await storeKit.refreshEntitlements()
                    }
                }
                .onDisappear {
                    remoteServer.stop()
                }
        }
    }
}

struct AtelierRootView: View {
    @EnvironmentObject private var studioState: StudioState
    @EnvironmentObject private var storeKit: StoreKitManager
    @EnvironmentObject private var remoteServer: LocalRemoteServer
    @FocusState private var focusedScene: AtelierScene?

    private let alabaster = Color(red: 0.918, green: 0.906, blue: 0.882)
    private let charcoal = Color(red: 0.16, green: 0.15, blue: 0.14)

    var body: some View {
        ZStack(alignment: .bottom) {
            StudioCanvasView()
                .ignoresSafeArea()

            if studioState.showDock {
                VStack(spacing: 18) {
                    HStack(spacing: 20) {
                        Text("ATELIER STUDIO")
                            .font(.system(size: 20, weight: .medium))
                            .tracking(3)
                            .foregroundColor(charcoal.opacity(0.85))

                        Spacer()

                        if remoteServer.isRunning {
                            Text("Remote :\(remoteServer.port)")
                                .font(.system(size: 18, weight: .regular))
                                .foregroundColor(charcoal.opacity(0.65))
                                .padding(.horizontal, 16)
                                .padding(.vertical, 6)
                                .background(alabaster.opacity(0.72))
                                .clipShape(Capsule())
                        }

                        Text(storeKit.isPro ? "PRO" : "FREE")
                            .font(.system(size: 16, weight: .semibold))
                            .tracking(1.5)
                            .foregroundColor(storeKit.isPro ? alabaster : charcoal)
                            .padding(.horizontal, 16)
                            .padding(.vertical, 6)
                            .background(storeKit.isPro ? charcoal : alabaster.opacity(0.75))
                            .clipShape(Capsule())
                    }
                    .padding(.horizontal, 48)

                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 20) {
                            ForEach(AtelierScene.allCases) { item in
                                Button {
                                    studioState.scene = item
                                } label: {
                                    HStack(spacing: 10) {
                                        Image(systemName: item.systemImage)
                                            .font(.system(size: 20))
                                        Text(item.rawValue)
                                            .font(.system(size: 22, weight: studioState.scene == item ? .semibold : .regular))
                                        if item.isPro && !storeKit.isPro {
                                            Text("PRO")
                                                .font(.system(size: 13, weight: .bold))
                                                .padding(.horizontal, 8)
                                                .padding(.vertical, 3)
                                                .background(charcoal.opacity(0.14))
                                                .clipShape(Capsule())
                                        }
                                    }
                                    .foregroundColor(studioState.scene == item ? alabaster : charcoal)
                                    .padding(.horizontal, 26)
                                    .padding(.vertical, 16)
                                    .background(studioState.scene == item ? charcoal : alabaster.opacity(0.82))
                                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                                }
                                .buttonStyle(.plain)
                                .focused($focusedScene, equals: item)
                                .scaleEffect(focusedScene == item ? 1.06 : 1.0)
                                .animation(.easeOut(duration: 0.16), value: focusedScene)
                            }
                        }
                        .padding(.horizontal, 48)
                        .padding(.vertical, 12)
                    }
                }
                .padding(.top, 24)
                .padding(.bottom, 32)
                .background(
                    LinearGradient(
                        colors: [alabaster.opacity(0.0), alabaster.opacity(0.78), alabaster.opacity(0.92)],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                    .ignoresSafeArea(edges: .bottom)
                )
            }
        }
        .onPlayPauseCommand {
            withAnimation(.easeInOut(duration: 0.25)) {
                studioState.showDock.toggle()
            }
        }
        .onAppear {
            focusedScene = .backdrop
        }
    }
}
