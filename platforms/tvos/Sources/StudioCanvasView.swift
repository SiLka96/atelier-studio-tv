import SwiftUI

struct StudioCanvasView: View {
    @EnvironmentObject private var studioState: StudioState
    @EnvironmentObject private var storeKit: StoreKitManager

    var body: some View {
        ZStack {
            switch studioState.scene {
            case .backdrop:
                backdropLayer
            case .lightSweep:
                lightSweepLayer
            case .fillLight:
                fillLightLayer
            case .windowGobos:
                windowGobosLayer
            case .vfxKey:
                vfxKeyLayer
            case .ambient:
                ambientClockLayer
            case .calibrate:
                calibrateLayer
            }
        }
        .opacity(studioState.brightness)
    }

    private var backdropLayer: some View {
        LinearGradient(
            colors: [
                Color(red: 0.945, green: 0.933, blue: 0.910),
                Color(red: 0.902, green: 0.878, blue: 0.847),
                Color(red: 0.855, green: 0.835, blue: 0.808)
            ],
            startPoint: .topLeading,
            endPoint: .bottomTrailing
        )
    }

    private var lightSweepLayer: some View {
        TimelineView(.animation) { timeline in
            let elapsed = timeline.date.timeIntervalSinceReferenceDate * studioState.sweepSpeed
            let shift = CGFloat(sin(elapsed) * 0.35 + 0.5)

            Canvas { context, size in
                let baseRect = CGRect(origin: .zero, size: size)
                context.fill(
                    Path(baseRect),
                    with: .color(Color(red: 0.918, green: 0.906, blue: 0.882))
                )

                let start = CGPoint(x: size.width * (shift - 0.35), y: 0)
                let end = CGPoint(x: size.width * (shift + 0.35), y: size.height)
                let beamGradient = Gradient(colors: [
                    Color.white.opacity(0.0),
                    Color(red: 1.0, green: 0.985, blue: 0.945).opacity(0.75),
                    Color.white.opacity(0.0)
                ])
                context.fill(
                    Path(baseRect),
                    with: .linearGradient(beamGradient, startPoint: start, endPoint: end)
                )
            }
        }
    }

    private var fillLightLayer: some View {
        kelvinColor(for: studioState.kelvin)
            .overlay(
                RadialGradient(
                    colors: [Color.white.opacity(0.28), Color.clear],
                    center: .center,
                    startRadius: 80,
                    endRadius: 960
                )
            )
    }

    private var windowGobosLayer: some View {
        ZStack {
            backdropLayer

            Canvas { context, size in
                let slatCount = 7
                let slatHeight = size.height / CGFloat(slatCount * 2)
                let shadowColor = Color(red: 0.14, green: 0.13, blue: 0.12).opacity(0.18)

                for i in 0..<slatCount {
                    let y = CGFloat(i) * slatHeight * 2.1 + size.height * 0.06
                    var path = Path()
                    path.move(to: CGPoint(x: -40, y: y + 90))
                    path.addLine(to: CGPoint(x: size.width + 40, y: y - 90))
                    path.addLine(to: CGPoint(x: size.width + 40, y: y - 90 + slatHeight))
                    path.addLine(to: CGPoint(x: -40, y: y + 90 + slatHeight))
                    path.closeSubpath()
                    context.fill(path, with: .color(shadowColor))
                }
            }

            if !storeKit.isPro {
                Text("WINDOW & GOBOS · PRO PREVIEW")
                    .font(.system(size: 20, weight: .medium))
                    .tracking(4)
                    .foregroundColor(Color.black.opacity(0.35))
                    .padding(.horizontal, 28)
                    .padding(.vertical, 12)
                    .background(Color.white.opacity(0.65))
                    .clipShape(Capsule())
            }
        }
    }

    private var vfxKeyLayer: some View {
        ZStack {
            vfxBackgroundColor

            if studioState.showTrackingMarkers {
                Canvas { context, size in
                    let markerColor = studioState.vfxMode == .grey18 ? Color.black.opacity(0.55) : Color.white.opacity(0.75)
                    let cols: [CGFloat] = [0.2, 0.5, 0.8]
                    let rows: [CGFloat] = [0.2, 0.5, 0.8]
                    let arm: CGFloat = 18
                    let stroke = StrokeStyle(lineWidth: 4, lineCap: .round)

                    for rx in cols {
                        for ry in rows {
                            let cx = size.width * rx
                            let cy = size.height * ry
                            var cross = Path()
                            cross.move(to: CGPoint(x: cx - arm, y: cy))
                            cross.addLine(to: CGPoint(x: cx + arm, y: cy))
                            cross.move(to: CGPoint(x: cx, y: cy - arm))
                            cross.addLine(to: CGPoint(x: cx, y: cy + arm))
                            context.stroke(cross, with: .color(markerColor), style: stroke)
                        }
                    }
                }
            }
        }
    }

    private var vfxBackgroundColor: Color {
        switch studioState.vfxMode {
        case .green:
            return Color(red: 0.0, green: 0.694, blue: 0.251)
        case .blue:
            return Color(red: 0.0, green: 0.278, blue: 0.733)
        case .grey18:
            return Color(red: 0.467, green: 0.467, blue: 0.467)
        }
    }

    private var ambientClockLayer: some View {
        TimelineView(.periodic(from: .now, by: 1.0)) { timeline in
            ZStack {
                Color(red: 0.11, green: 0.105, blue: 0.10)

                VStack(spacing: 14) {
                    Text(timeline.date, format: .dateTime.hour().minute())
                        .font(.system(size: 164, weight: .ultraLight, design: .rounded))
                        .foregroundColor(Color(red: 0.918, green: 0.906, blue: 0.882).opacity(0.9))

                    Text(timeline.date, format: .dateTime.weekday(.wide).month(.wide).day())
                        .font(.system(size: 30, weight: .light))
                        .tracking(2)
                        .foregroundColor(Color(red: 0.918, green: 0.906, blue: 0.882).opacity(0.55))
                }
            }
        }
    }

    private var calibrateLayer: some View {
        HStack(spacing: 0) {
            Color(red: 0.06, green: 0.06, blue: 0.06)
            Color(red: 0.18, green: 0.18, blue: 0.18)
            Color(red: 0.467, green: 0.467, blue: 0.467)
            Color(red: 0.75, green: 0.75, blue: 0.75)
            Color(red: 0.94, green: 0.94, blue: 0.94)
        }
    }

    private func kelvinColor(for kelvin: Double) -> Color {
        let clamped = min(max(kelvin, 2700), 7500)
        let t = (clamped - 2700) / (7500 - 2700)
        let r = 1.0 - (0.12 * t)
        let g = 0.84 + (0.12 * t)
        let b = 0.65 + (0.35 * t)
        return Color(red: r, green: g, blue: b)
    }
}
