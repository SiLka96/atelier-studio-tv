# Keep all Atelier Studio classes and WebView JavaScript bridge methods
-keep class com.atelier.studio.** { *; }
-keepclassmembers class com.atelier.studio.** {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
-keepattributes *Annotation*
