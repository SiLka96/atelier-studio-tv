import Foundation
import Network

/// Lightweight local Wi-Fi HTTP listener using Network.framework on port 3737.
/// Serves health status and accepts JSON state updates from companion remotes.
final class LocalRemoteServer: ObservableObject {
    @Published private(set) var isRunning = false
    @Published private(set) var port: UInt16 = 3737

    var onStateUpdate: (([String: Any]) -> Void)?
    var stateProvider: (() -> [String: Any])?

    private var listener: NWListener?
    private let queue = DispatchQueue(label: "com.atelier.studio.remoteServer")

    func start(preferredPort: UInt16 = 3737) {
        guard listener == nil else { return }
        guard let nwPort = NWEndpoint.Port(rawValue: preferredPort) else { return }

        do {
            let params = NWParameters.tcp
            params.allowLocalEndpointReuse = true
            let nwListener = try NWListener(using: params, on: nwPort)

            nwListener.stateUpdateHandler = { [weak self] state in
                guard let self else { return }
                DispatchQueue.main.async {
                    switch state {
                    case .ready:
                        self.port = nwListener.port?.rawValue ?? preferredPort
                        self.isRunning = true
                    case .failed, .cancelled:
                        self.isRunning = false
                    default:
                        break
                    }
                }
            }

            nwListener.newConnectionHandler = { [weak self] connection in
                self?.handle(connection: connection)
            }

            nwListener.start(queue: queue)
            listener = nwListener
        } catch {
            DispatchQueue.main.async {
                self.isRunning = false
            }
        }
    }

    func stop() {
        listener?.cancel()
        listener = nil
        DispatchQueue.main.async {
            self.isRunning = false
        }
    }

    private func handle(connection: NWConnection) {
        connection.start(queue: queue)
        connection.receive(minimumIncompleteLength: 1, maximumLength: 65_536) { [weak self] data, _, _, _ in
            guard let self, let data, let raw = String(data: data, encoding: .utf8) else {
                connection.cancel()
                return
            }

            let responseData = self.route(rawRequest: raw)
            connection.send(content: responseData, completion: .contentProcessed { _ in
                connection.cancel()
            })
        }
    }

    private func route(rawRequest: String) -> Data {
        let components = rawRequest.components(separatedBy: "\r\n\r\n")
        let headerPart = components.first ?? ""
        let bodyPart = components.count > 1 ? components.dropFirst().joined(separator: "\r\n\r\n") : ""
        let requestLine = headerPart.components(separatedBy: "\r\n").first ?? ""
        let tokens = requestLine.split(separator: " ")

        guard tokens.count >= 2 else {
            return makeJSONResponse(status: "400 Bad Request", object: ["error": "Invalid request"])
        }

        let method = String(tokens[0]).uppercased()
        let path = String(tokens[1]).components(separatedBy: "?").first ?? "/"

        if method == "OPTIONS" {
            return makeResponse(status: "204 No Content", contentType: "text/plain", body: Data())
        }

        switch (method, path) {
        case ("GET", "/api/health"):
            return makeJSONResponse(
                status: "200 OK",
                object: [
                    "ok": true,
                    "name": "Atelier Studio Pro",
                    "version": "2.1.0",
                    "platform": "tvos",
                    "embedded": true
                ]
            )

        case ("GET", "/api/state"):
            let snapshot = stateProvider?() ?? ["version": "2.1.0"]
            return makeJSONResponse(status: "200 OK", object: snapshot)

        case ("POST", "/api/state"):
            if let bodyData = bodyPart.data(using: .utf8),
               let json = try? JSONSerialization.jsonObject(with: bodyData) as? [String: Any] {
                onStateUpdate?(json)
                return makeJSONResponse(status: "200 OK", object: ["ok": true, "applied": json])
            }
            return makeJSONResponse(status: "400 Bad Request", object: ["error": "Invalid JSON body"])

        default:
            return makeJSONResponse(status: "404 Not Found", object: ["error": "Not found"])
        }
    }

    private func makeJSONResponse(status: String, object: [String: Any]) -> Data {
        let body = (try? JSONSerialization.data(withJSONObject: object, options: [])) ?? Data("{}".utf8)
        return makeResponse(status: status, contentType: "application/json; charset=utf-8", body: body)
    }

    private func makeResponse(status: String, contentType: String, body: Data) -> Data {
        let headers = [
            "HTTP/1.1 \(status)",
            "Content-Type: \(contentType)",
            "Content-Length: \(body.count)",
            "Connection: close",
            "Access-Control-Allow-Origin: *",
            "Access-Control-Allow-Methods: GET, POST, OPTIONS",
            "Access-Control-Allow-Headers: Content-Type",
            "",
            ""
        ].joined(separator: "\r\n")

        var data = Data(headers.utf8)
        data.append(body)
        return data
    }
}
