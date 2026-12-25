# OMEGA FLOAT — Native Android Floating Touchpad & Smart Cursor

Production Kotlin Android project implementing a system-wide floating touchpad, independent movable power bubble, independent CLICK button, and real `AccessibilityService` + `dispatchGesture` cursor engine.

## Requirements
- Android Studio Ladybug (2024.2+) or newer
- JDK 17
- Android SDK Platform 35 (`compileSdk = 35`, `targetSdk = 35`, `minSdk = 26`)
- No root required

## Build Debug & Release APKs

### Option A — Android Studio
1. Extract this archive and open the folder in **Android Studio**.
2. Wait for Gradle Sync to download dependencies automatically.
3. **Debug APK:** `Build -> Build Bundle(s) / APK(s) -> Build APK(s)`
   Output: `app/build/outputs/apk/debug/app-debug.apk`
4. **Signed Release APK:** `Build -> Generate Signed Bundle / APK -> APK`, create or select your keystore, pick `release`.
   Output: `app/build/outputs/apk/release/app-release.apk`

### Option B — Command Line (Gradle)
```bash
gradle :app:assembleDebug
gradle :app:assembleRelease
```

To sign Release APKs automatically from CLI, create `keystore.properties` in the root directory:
```properties
storeFile=/path/to/omega-release.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=omegafloat
keyPassword=YOUR_KEY_PASSWORD
```

### Option C — GitHub Actions (No Local Android Studio Needed)
Push this folder to a GitHub repository. The included `.github/workflows/build-apk.yml` compiles both Debug and Release APKs and uploads them as downloadable artifacts.

## Install via ADB
```bash
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

## First-Run Permission Activation
Open **OMEGA FLOAT** on your phone and complete the guided steps:
1. **Display over other apps** — Enables floating touchpad, cursor, power bubble, and click button above other apps.
2. **Accessibility Service** — Enable *OMEGA FLOAT Pointer Engine* in Android Settings so taps, double-taps, long-presses, drags, scrolling, Back, Home, and Recents execute on real UI elements.
   - *Android 13+ note for sideloaded APKs:* If Android shows "Restricted setting", open **Settings -> Apps -> OMEGA FLOAT -> ⋮ (top right) -> Allow restricted settings**, then return to Accessibility settings and turn it on.
3. **Notifications (Android 13+)** — Allows the required Foreground Service notification while the floating controller is running.

## Architecture Overview
- `data/OmegaConfig.kt` — Immutable configuration model, theme palettes, handedness, cursor physics.
- `data/OmegaPreferences.kt` — Persistent `SharedPreferences` repository exposing a reactive `StateFlow<OmegaConfig>`.
- `service/OmegaAccessibilityService.kt` — Executes real `dispatchGesture` taps, double-taps, long-presses, continuous drag-and-drop (`willContinue`), scrolls, and `performGlobalAction` Back/Home/Recents.
- `service/FloatingControllerService.kt` — Foreground Service managing `WindowManager` overlays, portrait/landscape adaptation, IME keyboard detection, and screen-boundary clamping.
- `ui/overlay/CursorOverlayView.kt` — Non-touchable (`FLAG_NOT_TOUCHABLE`) system cursor overlay that never blocks its own dispatched clicks.
- `ui/overlay/PowerBubbleOverlay.kt` — Movable floating bubble (tap = toggle touchpad, long-press = reposition), independent size & 10%–100% opacity.
- `ui/overlay/FloatingClickOverlay.kt` — Independently accessible floating CLICK button positioned above the touchpad or anywhere on screen.
- `ui/overlay/TouchpadOverlayView.kt` — Exact 4-column translucent dark charcoal glass controller matching the layout blueprint, with left/right hand mirroring.
- `ui/MainActivity.kt` — First-run permission onboarding with live authorization checks and direct Android Settings intents.
- `ui/SettingsActivity.kt` — Full customization suite (dimensions, cursor speed/sensitivity, opacity, themes, handedness, hide-in-landscape, keyboard minimize, animations).
