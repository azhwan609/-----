import type { AndroidProjectFile } from './types';

export const gradleFiles: AndroidProjectFile[] = [
  {
    path: 'settings.gradle.kts',
    language: 'gradle',
    group: 'Build & CI',
    summary: 'Root Gradle settings declaring repositories and the :app module.',
    content: `pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\\\.android.*")
                includeGroupByRegex("com\\\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "OmegaFloat"
include(":app")
`,
  },
  {
    path: 'build.gradle.kts',
    language: 'gradle',
    group: 'Build & CI',
    summary: 'Top-level Gradle plugin declarations (AGP 8.7.3 + Kotlin 2.0.21).',
    content: `plugins {
    id("com.android.application") version "8.7.3" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
}
`,
  },
  {
    path: 'gradle.properties',
    language: 'properties',
    group: 'Build & CI',
    summary: 'AndroidX, Kotlin code style, and JVM memory configuration.',
    content: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
org.gradle.parallel=true
org.gradle.caching=true
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`,
  },
  {
    path: 'app/build.gradle.kts',
    language: 'gradle',
    group: 'Build & CI',
    summary: 'App module config targeting Android 15 (API 35) with minSdk 26 (Android 8.0) and release signing support.',
    content: `import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val keystorePropsFile = rootProject.file("keystore.properties")
val keystoreProps = Properties().apply {
    if (keystorePropsFile.exists()) {
        keystorePropsFile.inputStream().use(::load)
    }
}

android {
    namespace = "com.omegafloat.cursor"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.omegafloat.cursor"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    signingConfigs {
        if (keystorePropsFile.exists()) {
            create("release") {
                storeFile = file(keystoreProps.getProperty("storeFile"))
                storePassword = keystoreProps.getProperty("storePassword")
                keyAlias = keystoreProps.getProperty("keyAlias")
                keyPassword = keystoreProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
            isDebuggable = true
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfigs.findByName("release")?.let {
                signingConfig = it
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        viewBinding = true
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.lifecycle:lifecycle-service:2.8.7")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
}
`,
  },
  {
    path: 'app/proguard-rules.pro',
    language: 'properties',
    group: 'Build & CI',
    summary: 'ProGuard / R8 keep rules preserving Android AccessibilityService and overlay components.',
    content: `-keep class com.omegafloat.cursor.service.OmegaAccessibilityService { *; }
-keep class com.omegafloat.cursor.service.FloatingControllerService { *; }
-keep class com.omegafloat.cursor.data.** { *; }
`,
  },
  {
    path: '.gitignore',
    language: 'gitignore',
    group: 'Build & CI',
    summary: 'Standard Android Studio / Gradle ignore file keeping keystores out of source control.',
    content: `*.iml
.gradle/
/local.properties
/.idea/
.DS_Store
/build/
/app/build/
/captures/
keystore.properties
*.jks
*.keystore
`,
  },
  {
    path: '.github/workflows/build-apk.yml',
    language: 'yaml',
    group: 'Build & CI',
    summary: 'Ready-to-run GitHub Actions workflow that compiles real Debug and Release APKs in the cloud.',
    content: `name: Build Omega Float APKs

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          java-version: "17"
          distribution: "temurin"

      - name: Setup Android SDK
        uses: android-actions/setup-android@v3
        with:
          packages: "platform-tools platforms;android-35 build-tools;35.0.0"

      - name: Setup Gradle 8.10.2
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: "8.10.2"

      - name: Build Debug APK
        run: gradle :app:assembleDebug --stacktrace

      - name: Build Release APK (unsigned unless keystore secrets set)
        run: gradle :app:assembleRelease --stacktrace

      - name: Upload Debug APK
        uses: actions/upload-artifact@v4
        with:
          name: omega-float-debug-apk
          path: app/build/outputs/apk/debug/*.apk

      - name: Upload Release APK
        uses: actions/upload-artifact@v4
        with:
          name: omega-float-release-apk
          path: app/build/outputs/apk/release/*.apk
`,
  },
  {
    path: 'README.md',
    language: 'markdown',
    group: 'Build & CI',
    summary: 'Complete instructions for opening in Android Studio, building Debug/Release APKs, ADB install, and granting permissions.',
    content: `# OMEGA FLOAT — Native Android Floating Touchpad & Smart Cursor

Production Kotlin Android project implementing a system-wide floating touchpad, independent movable power bubble, independent CLICK button, and real \`AccessibilityService\` + \`dispatchGesture\` cursor engine.

## Requirements
- Android Studio Ladybug (2024.2+) or newer
- JDK 17
- Android SDK Platform 35 (\`compileSdk = 35\`, \`targetSdk = 35\`, \`minSdk = 26\`)
- No root required

## Build Debug & Release APKs

### Option A — Android Studio
1. Extract this archive and open the folder in **Android Studio**.
2. Wait for Gradle Sync to download dependencies automatically.
3. **Debug APK:** \`Build -> Build Bundle(s) / APK(s) -> Build APK(s)\`
   Output: \`app/build/outputs/apk/debug/app-debug.apk\`
4. **Signed Release APK:** \`Build -> Generate Signed Bundle / APK -> APK\`, create or select your keystore, pick \`release\`.
   Output: \`app/build/outputs/apk/release/app-release.apk\`

### Option B — Command Line (Gradle)
\`\`\`bash
gradle :app:assembleDebug
gradle :app:assembleRelease
\`\`\`

To sign Release APKs automatically from CLI, create \`keystore.properties\` in the root directory:
\`\`\`properties
storeFile=/path/to/omega-release.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=omegafloat
keyPassword=YOUR_KEY_PASSWORD
\`\`\`

### Option C — GitHub Actions (No Local Android Studio Needed)
Push this folder to a GitHub repository. The included \`.github/workflows/build-apk.yml\` compiles both Debug and Release APKs and uploads them as downloadable artifacts.

## Install via ADB
\`\`\`bash
adb install -r app/build/outputs/apk/debug/app-debug.apk
\`\`\`

## First-Run Permission Activation
Open **OMEGA FLOAT** on your phone and complete the guided steps:
1. **Display over other apps** — Enables floating touchpad, cursor, power bubble, and click button above other apps.
2. **Accessibility Service** — Enable *OMEGA FLOAT Pointer Engine* in Android Settings so taps, double-taps, long-presses, drags, scrolling, Back, Home, and Recents execute on real UI elements.
   - *Android 13+ note for sideloaded APKs:* If Android shows "Restricted setting", open **Settings -> Apps -> OMEGA FLOAT -> ⋮ (top right) -> Allow restricted settings**, then return to Accessibility settings and turn it on.
3. **Notifications (Android 13+)** — Allows the required Foreground Service notification while the floating controller is running.

## Architecture Overview
- \`data/OmegaConfig.kt\` — Immutable configuration model, theme palettes, handedness, cursor physics.
- \`data/OmegaPreferences.kt\` — Persistent \`SharedPreferences\` repository exposing a reactive \`StateFlow<OmegaConfig>\`.
- \`service/OmegaAccessibilityService.kt\` — Executes real \`dispatchGesture\` taps, double-taps, long-presses, continuous drag-and-drop (\`willContinue\`), scrolls, and \`performGlobalAction\` Back/Home/Recents.
- \`service/FloatingControllerService.kt\` — Foreground Service managing \`WindowManager\` overlays, portrait/landscape adaptation, IME keyboard detection, and screen-boundary clamping.
- \`ui/overlay/CursorOverlayView.kt\` — Non-touchable (\`FLAG_NOT_TOUCHABLE\`) system cursor overlay that never blocks its own dispatched clicks.
- \`ui/overlay/PowerBubbleOverlay.kt\` — Movable floating bubble (tap = toggle touchpad, long-press = reposition), independent size & 10%–100% opacity.
- \`ui/overlay/FloatingClickOverlay.kt\` — Independently accessible floating CLICK button positioned above the touchpad or anywhere on screen.
- \`ui/overlay/TouchpadOverlayView.kt\` — Exact 4-column translucent dark charcoal glass controller matching the layout blueprint, with left/right hand mirroring.
- \`ui/MainActivity.kt\` — First-run permission onboarding with live authorization checks and direct Android Settings intents.
- \`ui/SettingsActivity.kt\` — Full customization suite (dimensions, cursor speed/sensitivity, opacity, themes, handedness, hide-in-landscape, keyboard minimize, animations).
`,
  },
];
