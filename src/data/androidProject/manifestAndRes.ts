import type { AndroidProjectFile } from './types';

export const manifestAndResFiles: AndroidProjectFile[] = [
  {
    path: 'app/src/main/AndroidManifest.xml',
    language: 'xml',
    group: 'Manifest & Resources',
    summary: 'Declares overlay, foreground service, notification, vibrate permissions, AccessibilityService, and Activities.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.VIBRATE" />

    <application
        android:allowBackup="true"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.OmegaFloat">

        <activity
            android:name=".ui.MainActivity"
            android:exported="true"
            android:launchMode="singleTop">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <activity
            android:name=".ui.SettingsActivity"
            android:exported="false"
            android:label="@string/settings_title"
            android:parentActivityName=".ui.MainActivity" />

        <service
            android:name=".service.FloatingControllerService"
            android:enabled="true"
            android:exported="false"
            android:foregroundServiceType="specialUse">
            <property
                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
                android:value="System-wide floating touchpad overlay and pointer controller" />
        </service>

        <service
            android:name=".service.OmegaAccessibilityService"
            android:exported="false"
            android:label="@string/accessibility_service_label"
            android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE">
            <intent-filter>
                <action android:name="android.accessibilityservice.AccessibilityService" />
            </intent-filter>
            <meta-data
                android:name="android.accessibilityservice"
                android:resource="@xml/accessibility_service_config" />
        </service>

    </application>
</manifest>
`,
  },
  {
    path: 'app/src/main/res/xml/accessibility_service_config.xml',
    language: 'xml',
    group: 'Manifest & Resources',
    summary: 'Enables gesture dispatching and interactive window awareness for real pointer interaction.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:accessibilityEventTypes="typeWindowStateChanged|typeWindowContentChanged|typeViewScrolled"
    android:accessibilityFeedbackType="feedbackGeneric"
    android:accessibilityFlags="flagDefault|flagRetrieveInteractiveWindows"
    android:canPerformGestures="true"
    android:canRetrieveWindowContent="true"
    android:description="@string/accessibility_service_description"
    android:notificationTimeout="80"
    android:settingsActivity="com.omegafloat.cursor.ui.SettingsActivity" />
`,
  },
  {
    path: 'app/src/main/res/values/strings.xml',
    language: 'xml',
    group: 'Manifest & Resources',
    summary: 'Human-readable labels, permission rationale strings, and foreground notification text.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">OMEGA FLOAT</string>
    <string name="settings_title">Touchpad Customize</string>
    <string name="accessibility_service_label">OMEGA FLOAT Pointer Engine</string>
    <string name="accessibility_service_description">
        Moves the floating cursor and performs taps, double-taps, long-presses, drags, scrolls, Back, Home, and Recent Apps on screen when you interact with the OMEGA FLOAT touchpad. No personal data is collected or transmitted.
    </string>
    <string name="notif_channel_name">Floating Controller</string>
    <string name="notif_title">OMEGA FLOAT is active</string>
    <string name="notif_text">Tap to open settings or use the floating bubble to show/hide the touchpad.</string>
    <string name="notif_stop">Stop</string>
    <string name="notif_toggle">Toggle</string>
</resources>
`,
  },
  {
    path: 'app/src/main/res/values/colors.xml',
    language: 'xml',
    group: 'Manifest & Resources',
    summary: 'Dark charcoal near-black canvas, glass layers, electric blue, violet, and crisp white/lavender ink colors.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="omega_bg">#FF090B10</color>
    <color name="omega_surface">#FF12151E</color>
    <color name="omega_surface_elevated">#FF1A1F2C</color>
    <color name="omega_divider">#22FFFFFF</color>
    <color name="omega_text_primary">#FFEEF1F7</color>
    <color name="omega_text_secondary">#FF9AA3B8</color>
    <color name="omega_blue">#FF3B82F6</color>
    <color name="omega_blue_glow">#FF60A5FA</color>
    <color name="omega_violet">#FF8B5CF6</color>
    <color name="omega_violet_glow">#FFC4B5FD</color>
    <color name="omega_coral_click">#FFEF6C75</color>
    <color name="omega_mono">#FFE2E8F0</color>
</resources>
`,
  },
  {
    path: 'app/src/main/res/values/themes.xml',
    language: 'xml',
    group: 'Manifest & Resources',
    summary: 'Material 3 Dark base theme with edge-to-edge charcoal system bars.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.OmegaFloat" parent="Theme.Material3.Dark.NoActionBar">
        <item name="android:windowBackground">@color/omega_bg</item>
        <item name="android:statusBarColor">@color/omega_bg</item>
        <item name="android:navigationBarColor">@color/omega_bg</item>
        <item name="colorPrimary">@color/omega_blue</item>
        <item name="colorSecondary">@color/omega_violet</item>
        <item name="colorSurface">@color/omega_surface</item>
        <item name="colorOnSurface">@color/omega_text_primary</item>
    </style>
</resources>
`,
  },
];
