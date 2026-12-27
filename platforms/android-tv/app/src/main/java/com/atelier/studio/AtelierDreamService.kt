package com.atelier.studio

import android.annotation.SuppressLint
import android.graphics.Color
import android.service.dreams.DreamService
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient

/**
 * Native Android TV / Google TV DreamService (screensaver).
 * Launches Atelier in non-interactive, OLED-safe fullscreen ambient mode.
 */
class AtelierDreamService : DreamService() {

    private var webView: WebView? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        isInteractive = false
        isFullscreen = true
        isScreenBright = false

        val ambientView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#EAE7E1"))
            webViewClient = WebViewClient()
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                mediaPlaybackRequiresUserGesture = false
                allowFileAccess = true
                cacheMode = WebSettings.LOAD_DEFAULT
                useWideViewPort = true
                loadWithOverviewMode = true
            }
        }

        webView = ambientView
        setContentView(ambientView)
    }

    override fun onDreamingStarted() {
        super.onDreamingStarted()
        webView?.onResume()
        webView?.loadUrl(AMBIENT_URL)
    }

    override fun onDreamingStopped() {
        webView?.onPause()
        super.onDreamingStopped()
    }

    override fun onDetachedFromWindow() {
        webView?.destroy()
        webView = null
        super.onDetachedFromWindow()
    }

    companion object {
        private const val AMBIENT_URL = "file:///android_asset/web/index.html#ambient"
    }
}
