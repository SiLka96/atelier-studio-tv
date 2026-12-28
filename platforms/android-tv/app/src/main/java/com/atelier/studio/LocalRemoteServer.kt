package com.atelier.studio

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedInputStream
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.net.Inet4Address
import java.net.InetSocketAddress
import java.net.NetworkInterface
import java.net.ServerSocket
import java.net.Socket
import java.net.URLDecoder
import java.nio.charset.StandardCharsets
import java.util.UUID
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Pure-Kotlin embedded HTTP + SSE server for Atelier Studio Pro on Android TV.
 * Serves bundled assets from assets/web/ and handles local Wi-Fi remote sync APIs.
 */
class LocalRemoteServer(private val context: Context) {

    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    private val running = AtomicBoolean(false)
    private val stateLock = Any()

    private var serverSocket: ServerSocket? = null
    private var acceptExecutor: ExecutorService? = null
    private var clientExecutor: ExecutorService? = null
    private val sseClients = CopyOnWriteArrayList<SseClient>()

    @Volatile
    var port: Int = -1
        private set

    private var state: JSONObject = JSONObject().apply {
        put("scene", "backdrop")
        put("brightness", 1.0)
        put("updatedAt", System.currentTimeMillis())
    }

    private data class SseClient(
        val socket: Socket,
        val output: OutputStream,
        val lock: Any = Any()
    )

    private data class HttpRequest(
        val method: String,
        val path: String,
        val query: String,
        val headers: Map<String, String>,
        val body: ByteArray
    )

    /**
     * Starts the embedded server on the first available port in 3737..3745.
     * Returns the bound port, or -1 if binding fails.
     */
    fun start(): Int {
        if (running.get() && port > 0) return port

        var boundSocket: ServerSocket? = null
        var boundPort = -1
        for (candidate in START_PORT..END_PORT) {
            try {
                val socket = ServerSocket().apply {
                    reuseAddress = true
                    bind(InetSocketAddress(candidate))
                }
                boundSocket = socket
                boundPort = candidate
                break
            } catch (_: IOException) {
                // Port busy, try next
            }
        }

        if (boundSocket == null || boundPort < 0) {
            return -1
        }

        serverSocket = boundSocket
        port = boundPort
        running.set(true)

        acceptExecutor = Executors.newSingleThreadExecutor()
        clientExecutor = ThreadPoolExecutor(
            2,
            16,
            30L,
            TimeUnit.SECONDS,
            LinkedBlockingQueue(32),
            ThreadPoolExecutor.AbortPolicy()
        )

        acceptExecutor?.execute {
            while (running.get()) {
                try {
                    val socket = boundSocket.accept()
                    try {
                        clientExecutor?.execute { handleConnection(socket) }
                    } catch (_: Exception) {
                        try {
                            socket.close()
                        } catch (_: IOException) {
                            // Ignore
                        }
                    }
                } catch (_: IOException) {
                    if (!running.get()) break
                }
            }
        }

        return boundPort
    }

    fun stop() {
        if (!running.compareAndSet(true, false)) return

        sseClients.forEach { client ->
            try {
                client.socket.close()
            } catch (_: IOException) {
                // Ignore
            }
        }
        sseClients.clear()

        try {
            serverSocket?.close()
        } catch (_: IOException) {
            // Ignore
        }
        serverSocket = null

        acceptExecutor?.shutdownNow()
        acceptExecutor = null
        clientExecutor?.shutdownNow()
        clientExecutor = null
        port = -1
    }

    private fun handleConnection(socket: Socket) {
        var keepOpenForSse = false
        try {
            socket.soTimeout = 15_000
            val input = BufferedInputStream(socket.getInputStream())
            val output = socket.getOutputStream()
            val request = parseRequest(input) ?: return

            if (request.method == "OPTIONS") {
                sendResponse(output, 204, "No Content", "text/plain", ByteArray(0))
                return
            }

            when {
                request.method == "GET" && request.path == "/api/health" -> {
                    val json = JSONObject().apply {
                        put("ok", true)
                        put("name", "Atelier Studio Pro")
                        put("version", APP_VERSION)
                        put("embedded", true)
                    }
                    sendJson(output, 200, "OK", json)
                }

                request.method == "GET" && request.path == "/api/info" -> {
                    val lanIp = detectLanIpv4()
                    val activePort = if (port > 0) port else START_PORT
                    val json = JSONObject().apply {
                        put("lanIp", lanIp)
                        put("port", activePort)
                        put("remoteUrl", "http://$lanIp:$activePort/remote")
                        put("localhostRemoteUrl", "http://127.0.0.1:$activePort/remote")
                        put("tvUrl", "http://127.0.0.1:$activePort/")
                        put("connectedRemotes", sseClients.size)
                    }
                    sendJson(output, 200, "OK", json)
                }

                request.method == "GET" && request.path == "/api/state" -> {
                    val snapshot = synchronized(stateLock) { JSONObject(state.toString()) }
                    sendJson(output, 200, "OK", snapshot)
                }

                request.method == "POST" && request.path == "/api/state" -> {
                    val incoming = parseJsonBody(request.body)
                    val merged = synchronized(stateLock) {
                        val keys = incoming.keys()
                        while (keys.hasNext()) {
                            val key = keys.next()
                            state.put(key, incoming.get(key))
                        }
                        state.put("updatedAt", System.currentTimeMillis())
                        JSONObject(state.toString())
                    }
                    broadcastSse("state", merged.toString())
                    sendJson(output, 200, "OK", merged)
                }

                request.method == "GET" && request.path == "/api/events" -> {
                    keepOpenForSse = true
                    handleSse(socket, output)
                }

                request.method == "GET" && request.path == "/api/subscription" -> {
                    sendJson(output, 200, "OK", loadSubscription())
                }

                request.method == "POST" && request.path == "/api/subscription" -> {
                    val err = JSONObject()
                        .put("error", "Subscription changes must be performed through native Google Play Billing.")
                        .put("code", "BILLING_REQUIRED")
                    sendJson(output, 403, "Forbidden", err)
                }

                request.method == "POST" && request.path == "/api/subscription/reset" -> {
                    val err = JSONObject()
                        .put("error", "Subscription changes must be performed through native Google Play Billing.")
                        .put("code", "BILLING_REQUIRED")
                    sendJson(output, 403, "Forbidden", err)
                }

                request.method == "GET" && request.path == "/api/teleprompter" -> {
                    sendJson(output, 200, "OK", loadTeleprompter())
                }

                request.method == "POST" && request.path == "/api/teleprompter" -> {
                    val incoming = parseJsonBody(request.body)
                    val current = loadTeleprompter()
                    val keys = incoming.keys()
                    while (keys.hasNext()) {
                        val key = keys.next()
                        current.put(key, incoming.get(key))
                    }
                    current.put("updatedAt", System.currentTimeMillis())
                    saveTeleprompter(current)
                    broadcastSse("teleprompter", current.toString())
                    sendJson(output, 200, "OK", current)
                }

                request.method == "GET" && request.path == "/api/presets" -> {
                    sendJsonArray(output, 200, "OK", loadPresets())
                }

                request.method == "POST" && request.path == "/api/presets" -> {
                    val incoming = parseJsonBody(request.body)
                    val presets = loadPresets()
                    val id = incoming.optString("id").ifBlank { UUID.randomUUID().toString() }
                    incoming.put("id", id)
                    incoming.put("updatedAt", System.currentTimeMillis())

                    val updated = JSONArray()
                    var replaced = false
                    for (i in 0 until presets.length()) {
                        val item = presets.optJSONObject(i) ?: continue
                        if (item.optString("id") == id) {
                            updated.put(incoming)
                            replaced = true
                        } else {
                            updated.put(item)
                        }
                    }
                    if (!replaced) {
                        updated.put(incoming)
                    }
                    savePresets(updated)
                    broadcastSse("presets", updated.toString())
                    sendJson(output, 201, "Created", incoming)
                }

                request.method == "DELETE" && request.path.startsWith("/api/presets/") -> {
                    val targetId = URLDecoder.decode(
                        request.path.removePrefix("/api/presets/"),
                        StandardCharsets.UTF_8.name()
                    )
                    val presets = loadPresets()
                    val updated = JSONArray()
                    var removed = false
                    for (i in 0 until presets.length()) {
                        val item = presets.optJSONObject(i) ?: continue
                        if (item.optString("id") == targetId) {
                            removed = true
                        } else {
                            updated.put(item)
                        }
                    }
                    if (removed) {
                        savePresets(updated)
                        broadcastSse("presets", updated.toString())
                    }
                    val resp = JSONObject().apply {
                        put("ok", removed)
                        put("id", targetId)
                    }
                    sendJson(output, if (removed) 200 else 404, if (removed) "OK" else "Not Found", resp)
                }

                request.method == "GET" && request.path == "/api/media" -> {
                    sendJsonArray(output, 200, "OK", JSONArray())
                }

                request.method == "GET" || request.method == "HEAD" -> {
                    serveAsset(output, request.path, request.method == "HEAD")
                }

                else -> {
                    val err = JSONObject().put("error", "Not found")
                    sendJson(output, 404, "Not Found", err)
                }
            }
        } catch (_: Exception) {
            // Connection dropped or malformed request
        } finally {
            if (!keepOpenForSse) {
                try {
                    socket.close()
                } catch (_: IOException) {
                    // Ignore
                }
            }
        }
    }

    private fun handleSse(socket: Socket, output: OutputStream) {
        socket.soTimeout = 0
        val headers = buildString {
            append("HTTP/1.1 200 OK\r\n")
            append("Content-Type: text/event-stream; charset=utf-8\r\n")
            append("Cache-Control: no-cache\r\n")
            append("Connection: keep-alive\r\n")
            append("X-Content-Type-Options: nosniff\r\n")
            append("\r\n")
        }
        output.write(headers.toByteArray(StandardCharsets.UTF_8))
        output.flush()

        val client = SseClient(socket, output)
        sseClients.add(client)

        try {
            val stateJson = synchronized(stateLock) { state.toString() }
            writeSseEvent(client, "state", stateJson)
            writeSseEvent(client, "media", "[]")
            writeSseEvent(client, "presets", loadPresets().toString())
            writeSseEvent(client, "subscription", loadSubscription().toString())
            writeSseEvent(client, "teleprompter", loadTeleprompter().toString())

            while (running.get() && !socket.isClosed) {
                Thread.sleep(SSE_KEEP_ALIVE_MS)
                synchronized(client.lock) {
                    client.output.write(": keep-alive\n\n".toByteArray(StandardCharsets.UTF_8))
                    client.output.flush()
                }
            }
        } catch (_: Exception) {
            // Client disconnected or server shutting down
        } finally {
            sseClients.remove(client)
            try {
                socket.close()
            } catch (_: IOException) {
                // Ignore
            }
        }
    }

    private fun broadcastSse(event: String, jsonData: String) {
        val dead = mutableListOf<SseClient>()
        for (client in sseClients) {
            try {
                writeSseEvent(client, event, jsonData)
            } catch (_: IOException) {
                dead.add(client)
            }
        }
        if (dead.isNotEmpty()) {
            sseClients.removeAll(dead.toSet())
            dead.forEach {
                try {
                    it.socket.close()
                } catch (_: IOException) {
                    // Ignore
                }
            }
        }
    }

    private fun writeSseEvent(client: SseClient, event: String, data: String) {
        val payload = "event: $event\ndata: $data\n\n"
        synchronized(client.lock) {
            client.output.write(payload.toByteArray(StandardCharsets.UTF_8))
            client.output.flush()
        }
    }

    private fun serveAsset(output: OutputStream, rawPath: String, headOnly: Boolean) {
        val normalized = when (rawPath) {
            "/", "" -> "index.html"
            "/remote", "/remote/", "/remote.html" -> "remote.html"
            else -> rawPath.trimStart('/')
        }

        // Prevent path traversal
        val safePath = normalized.replace("\\", "/")
        if (safePath.contains("..")) {
            val err = JSONObject().put("error", "Forbidden")
            sendJson(output, 403, "Forbidden", err)
            return
        }

        val assetPath = "web/$safePath"
        val bytes = try {
            context.assets.open(assetPath).use { it.readBytes() }
        } catch (_: IOException) {
            null
        }

        if (bytes == null) {
            val err = JSONObject().put("error", "Asset not found").put("path", rawPath)
            sendJson(output, 404, "Not Found", err)
            return
        }

        val contentType = guessMimeType(safePath)
        sendResponse(output, 200, "OK", contentType, if (headOnly) ByteArray(0) else bytes, bytes.size)
    }

    private fun guessMimeType(path: String): String {
        val lower = path.lowercase()
        return when {
            lower.endsWith(".html") || lower.endsWith(".htm") -> "text/html; charset=utf-8"
            lower.endsWith(".css") -> "text/css; charset=utf-8"
            lower.endsWith(".js") || lower.endsWith(".mjs") -> "application/javascript; charset=utf-8"
            lower.endsWith(".json") -> "application/json; charset=utf-8"
            lower.endsWith(".svg") -> "image/svg+xml"
            lower.endsWith(".png") -> "image/png"
            lower.endsWith(".jpg") || lower.endsWith(".jpeg") -> "image/jpeg"
            lower.endsWith(".webp") -> "image/webp"
            lower.endsWith(".gif") -> "image/gif"
            lower.endsWith(".woff2") -> "font/woff2"
            lower.endsWith(".ico") -> "image/x-icon"
            else -> "application/octet-stream"
        }
    }

    private fun parseRequest(input: InputStream): HttpRequest? {
        val requestLine = readLineAscii(input) ?: return null
        if (requestLine.isBlank()) return null
        val parts = requestLine.split(" ")
        if (parts.size < 2) return null

        val method = parts[0].uppercase()
        val fullTarget = parts[1]
        val qIdx = fullTarget.indexOf('?')
        val path = if (qIdx >= 0) fullTarget.substring(0, qIdx) else fullTarget
        val query = if (qIdx >= 0) fullTarget.substring(qIdx + 1) else ""

        val headers = mutableMapOf<String, String>()
        var contentLength = 0
        while (true) {
            val line = readLineAscii(input) ?: break
            if (line.isEmpty()) break
            val colon = line.indexOf(':')
            if (colon > 0) {
                val name = line.substring(0, colon).trim().lowercase()
                val value = line.substring(colon + 1).trim()
                headers[name] = value
                if (name == "content-length") {
                    contentLength = value.toIntOrNull()?.coerceIn(0, MAX_BODY_BYTES) ?: 0
                }
            }
        }

        val body = if (contentLength > 0) {
            val buf = ByteArray(contentLength)
            var total = 0
            while (total < contentLength) {
                val read = input.read(buf, total, contentLength - total)
                if (read <= 0) break
                total += read
            }
            if (total == contentLength) buf else buf.copyOf(total)
        } else {
            ByteArray(0)
        }

        return HttpRequest(method, path, query, headers, body)
    }

    private fun readLineAscii(input: InputStream): String? {
        val out = ByteArrayOutputStream()
        var sawAny = false
        while (true) {
            val b = input.read()
            if (b == -1) {
                return if (sawAny) out.toString(StandardCharsets.ISO_8859_1.name()) else null
            }
            sawAny = true
            if (b == '\n'.code) {
                break
            }
            if (b != '\r'.code) {
                out.write(b)
            }
            if (out.size() > MAX_HEADER_LINE_BYTES) {
                break
            }
        }
        return out.toString(StandardCharsets.ISO_8859_1.name())
    }

    private fun parseJsonBody(body: ByteArray): JSONObject {
        if (body.isEmpty()) return JSONObject()
        return try {
            JSONObject(String(body, StandardCharsets.UTF_8))
        } catch (_: Exception) {
            JSONObject()
        }
    }

    private fun sendJson(output: OutputStream, status: Int, reason: String, obj: JSONObject) {
        val bytes = obj.toString().toByteArray(StandardCharsets.UTF_8)
        sendResponse(output, status, reason, "application/json; charset=utf-8", bytes)
    }

    private fun sendJsonArray(output: OutputStream, status: Int, reason: String, arr: JSONArray) {
        val bytes = arr.toString().toByteArray(StandardCharsets.UTF_8)
        sendResponse(output, status, reason, "application/json; charset=utf-8", bytes)
    }

    private fun sendResponse(
        output: OutputStream,
        status: Int,
        reason: String,
        contentType: String,
        body: ByteArray,
        contentLength: Int = body.size
    ) {
        val header = buildString {
            append("HTTP/1.1 $status $reason\r\n")
            append("Content-Type: $contentType\r\n")
            append("Content-Length: $contentLength\r\n")
            append("Connection: close\r\n")
            append("X-Content-Type-Options: nosniff\r\n")
            append("Cache-Control: no-store\r\n")
            append("\r\n")
        }
        output.write(header.toByteArray(StandardCharsets.UTF_8))
        if (body.isNotEmpty()) {
            output.write(body)
        }
        output.flush()
    }

    private fun detectLanIpv4(): String {
        try {
            val interfaces = NetworkInterface.getNetworkInterfaces() ?: return "127.0.0.1"
            val candidates = mutableListOf<Pair<String, Boolean>>()
            for (nif in interfaces) {
                if (!nif.isUp || nif.isLoopback || nif.isVirtual) continue
                val name = (nif.name ?: "").lowercase()
                if (name.contains("tun") || name.contains("tap") || name.contains("docker") ||
                    name.contains("vbox") || name.contains("vmnet") || name.contains("veth") ||
                    name.contains("tailscale") || name.contains("p2p")
                ) continue
                val addrs = nif.inetAddresses
                for (addr in addrs) {
                    if (addr is Inet4Address && !addr.isLoopbackAddress && !addr.isLinkLocalAddress) {
                        val ip = addr.hostAddress
                        if (!ip.isNullOrBlank() && !ip.startsWith("169.254.")) {
                            val isPrivateLan = ip.startsWith("192.168.") || ip.startsWith("10.") ||
                                Regex("^172\\.(1[6-9]|2\\d|3[01])\\.").containsMatchIn(ip)
                            candidates.add(ip to isPrivateLan)
                        }
                    }
                }
            }
            return candidates.firstOrNull { it.second }?.first
                ?: candidates.firstOrNull()?.first
                ?: "127.0.0.1"
        } catch (_: Exception) {
            // Fall through to loopback
        }
        return "127.0.0.1"
    }

    private fun defaultSubscription(): JSONObject = JSONObject().apply {
        put("tier", "free")
        put("plan", "free")
        put("active", false)
        put("source", "local")
        put("updatedAt", System.currentTimeMillis())
    }

    private fun loadSubscription(): JSONObject {
        val raw = prefs.getString(BillingBridge.KEY_SUBSCRIPTION, null)
        if (raw.isNullOrBlank()) return defaultSubscription()
        return try {
            JSONObject(raw)
        } catch (_: Exception) {
            defaultSubscription()
        }
    }

    private fun saveSubscription(obj: JSONObject) {
        prefs.edit().putString(BillingBridge.KEY_SUBSCRIPTION, obj.toString()).apply()
    }

    private fun loadTeleprompter(): JSONObject {
        val raw = prefs.getString(KEY_TELEPROMPTER, null)
        if (raw.isNullOrBlank()) {
            return JSONObject().apply {
                put("text", "")
                put("playing", false)
                put("speed", 1.0)
                put("fontSize", 42)
                put("mirror", false)
                put("updatedAt", System.currentTimeMillis())
            }
        }
        return try {
            JSONObject(raw)
        } catch (_: Exception) {
            JSONObject()
        }
    }

    private fun saveTeleprompter(obj: JSONObject) {
        prefs.edit().putString(KEY_TELEPROMPTER, obj.toString()).apply()
    }

    private fun loadPresets(): JSONArray {
        val raw = prefs.getString(KEY_PRESETS, null)
        if (raw.isNullOrBlank()) return JSONArray()
        return try {
            JSONArray(raw)
        } catch (_: Exception) {
            JSONArray()
        }
    }

    private fun savePresets(arr: JSONArray) {
        prefs.edit().putString(KEY_PRESETS, arr.toString()).apply()
    }

    companion object {
        private const val PREFS_NAME = BillingBridge.PREFS_NAME
        private const val KEY_TELEPROMPTER = "teleprompter_json"
        private const val KEY_PRESETS = "presets_json"

        private const val APP_VERSION = "2.1.0"
        private const val START_PORT = 3737
        private const val END_PORT = 3745
        private const val SSE_KEEP_ALIVE_MS = 15_000L
        private const val MAX_BODY_BYTES = 1_048_576
        private const val MAX_HEADER_LINE_BYTES = 8_192
    }
}
