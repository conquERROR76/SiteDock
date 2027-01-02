import java.util.Properties
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("rust")
}

val tauriProperties = Properties().apply {
    val propFile = file("tauri.properties")
    if (propFile.exists()) {
        propFile.inputStream().use { load(it) }
    }
}

// Upload key for Google Play, read from the git-ignored local.properties.
// Play App Signing re-signs the APKs that users receive.
val localProps = Properties().apply {
    val propFile = rootProject.file("local.properties")
    if (propFile.exists()) {
        propFile.inputStream().use { load(it) }
    }
}
val playKeyFile = localProps.getProperty("SITEDOCK_PLAY_STORE_FILE")?.let { file(it) }?.takeIf { it.exists() }

android {
    compileSdk = 37
    namespace = "com.sitedock.app"
    defaultConfig {
        manifestPlaceholders["usesCleartextTraffic"] = "false"
        applicationId = "com.sitedock.app"
        minSdk = 24
        targetSdk = 37
        versionCode = tauriProperties.getProperty("tauri.android.versionCode", "1").toInt()
        versionName = tauriProperties.getProperty("tauri.android.versionName", "1.0")
    }
    signingConfigs {
        if (playKeyFile != null) create("playUpload") {
            storeFile = playKeyFile
            storePassword = localProps.getProperty("SITEDOCK_PLAY_STORE_PASSWORD")
            keyAlias = localProps.getProperty("SITEDOCK_PLAY_KEY_ALIAS")
            keyPassword = localProps.getProperty("SITEDOCK_PLAY_KEY_PASSWORD")
        }
    }
    // Google Play build (bundlePlayStoreRelease). It lives in the existing "abi" dimension so that
    // the universal/arm64/... variants used for the GitHub APK keep their task names and signature.
    productFlavors {
        create("playStore") {
            dimension = "abi"
            applicationId = "com.bykyo.sitedock"
            // Targeting 37 blocks LAN import on Android 17 until ACCESS_LOCAL_NETWORK is requested.
            targetSdk = 36
            ndk {
                abiFilters += (project.findProperty("playAbis") as String? ?: "arm64-v8a,armeabi-v7a,x86_64").split(",")
            }
        }
    }
    buildTypes {
        getByName("debug") {
            manifestPlaceholders["usesCleartextTraffic"] = "true"
            isDebuggable = true
            isJniDebuggable = true
            isMinifyEnabled = false
            packaging {
                jniLibs.keepDebugSymbols.add("*/arm64-v8a/*.so")
                jniLibs.keepDebugSymbols.add("*/armeabi-v7a/*.so")
                jniLibs.keepDebugSymbols.add("*/x86/*.so")
                jniLibs.keepDebugSymbols.add("*/x86_64/*.so")
            }
        }
        getByName("release") {
            signingConfig = signingConfigs.getByName("debug")
            optimization {
               enable = true
            }
            proguardFiles(
                *fileTree(".") {
                  include("**/*.pro")
                  exclude("build/**")
                }.files.toTypedArray()
            )
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_1_8
        targetCompatibility = JavaVersion.VERSION_1_8
    }
    buildFeatures {
        buildConfig = true
    }
}

// The release build type is signed with the debug key for GitHub. Only the Play variant is overridden.
androidComponents {
    onVariants(selector().withFlavor("abi" to "playStore").withBuildType("release")) { variant ->
        val playKey = android.signingConfigs.findByName("playUpload")
            ?: throw GradleException("SITEDOCK_PLAY_* is missing in local.properties: the Play build cannot be signed.")
        variant.signingConfig.setConfig(playKey)
    }
}

kotlin {
    compilerOptions {
        jvmTarget = JvmTarget.JVM_1_8
    }
}

rust {
    rootDirRel = "../../../"
}

dependencies {
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("androidx.appcompat:appcompat:1.7.1")
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.lifecycle:lifecycle-process:2.10.0")
    testImplementation("junit:junit:4.13.2")
    androidTestImplementation("androidx.test.ext:junit:1.1.4")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.5.0")
}

apply(from = file("tauri.build.gradle.kts"))
