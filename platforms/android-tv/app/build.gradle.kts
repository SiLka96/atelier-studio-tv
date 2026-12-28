plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.atelier.studio"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.atelier.studio"
        minSdk = 24
        targetSdk = 35
        versionCode = 210
        versionName = "2.1.0"
    }

    val keystorePath = System.getenv("KEYSTORE_PATH")
    val keystorePass = System.getenv("KEYSTORE_PASS")
    val keyAlias = System.getenv("KEY_ALIAS")
    val keyPass = System.getenv("KEY_PASS")
    val keystoreFile = if (!keystorePath.isNullOrBlank()) file(keystorePath) else null
    val hasReleaseKeystore = keystoreFile != null &&
        keystoreFile.exists() &&
        !keystorePass.isNullOrBlank() &&
        !keyAlias.isNullOrBlank() &&
        !keyPass.isNullOrBlank()

    if (System.getenv("REQUIRE_RELEASE_SIGNING") == "true" && !hasReleaseKeystore) {
        throw GradleException("Release signing keystore required when REQUIRE_RELEASE_SIGNING=true")
    }

    signingConfigs {
        if (hasReleaseKeystore) {
            create("release") {
                storeFile = keystoreFile
                storeType = "PKCS12"
                storePassword = keystorePass
                this.keyAlias = keyAlias
                keyPassword = keyPass
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = if (hasReleaseKeystore) {
                signingConfigs.getByName("release")
            } else {
                signingConfigs.getByName("debug")
            }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        debug {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("com.android.billingclient:billing-ktx:7.1.1")
}
