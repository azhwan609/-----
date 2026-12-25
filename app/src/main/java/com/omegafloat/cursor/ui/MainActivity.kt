package com.omegafloat.cursor.ui

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import com.omegafloat.cursor.service.FloatingControllerService
import com.omegafloat.cursor.service.OmegaAccessibilityService
import com.omegafloat.cursor.util.ScreenBounds

class MainActivity : AppCompatActivity() {

    private lateinit var overlayStatus: TextView
    private lateinit var accessStatus: TextView
    private lateinit var notifStatus: TextView
    private lateinit var launchButton: Button

    private val notifLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { refreshPermissionStates() }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(buildContentView())
    }

    override fun onResume() {
        super.onResume()
        refreshPermissionStates()
    }

    private fun buildContentView(): ScrollView {
        val pad = ScreenBounds.dp(this, 20)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#090B10"))
            setPadding(pad, pad * 2, pad, pad * 2)
        }

        val title = TextView(this).apply {
            text = "OMEGA FLOAT"
            setTextColor(Color.parseColor("#EEF1F7"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 26f)
        }
        val subtitle = TextView(this).apply {
            text = "System-wide floating touchpad & AccessibilityService cursor controller."
            setTextColor(Color.parseColor("#9AA3B8"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
            setPadding(0, ScreenBounds.dp(context, 6), 0, ScreenBounds.dp(context, 24))
        }
        root.addView(title)
        root.addView(subtitle)

        val (overlayCard, oStatus) = permissionCard(
            title = "1. Display over other apps",
            desc = "Allows the floating touchpad, cursor, power bubble, and click button to float above browsers, games, and apps.",
            actionLabel = "Open Overlay Settings"
        ) {
            val intent = Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:$packageName")
            )
            startActivity(intent)
        }
        overlayStatus = oStatus
        root.addView(overlayCard)

        val (accessCard, aStatus) = permissionCard(
            title = "2. Accessibility Service",
            desc = "Required to dispatch real taps, double-taps, long-presses, drags, scrolling, Back, Home, and Recent Apps.",
            actionLabel = "Open Accessibility Settings"
        ) {
            startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
        }
        accessStatus = aStatus
        root.addView(accessCard)

        val restrictedInfo = TextView(this).apply {
            text = "Downloaded APK on Android 13–15? Android may block the Accessibility toggle until you allow restricted settings. Open App Info, tap ⋮ (top right) → Allow restricted settings, confirm, then return to Accessibility Settings and enable OMEGA FLOAT. This is an Android security step; the app cannot perform it for you."
            setTextColor(Color.parseColor("#FBBF24"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            setPadding(0, 0, 0, ScreenBounds.dp(this@MainActivity, 10))
        }
        root.addView(restrictedInfo)
        root.addView(makeSecondaryButton("Open App Info (Allow restricted settings)") {
            startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.parse("package:$packageName")
            })
        })

        val (notifCard, nStatus) = permissionCard(
            title = "3. Foreground Notification",
            desc = "Keeps the controller alive reliably across apps with quick Toggle and Stop actions.",
            actionLabel = "Grant Notification Access"
        ) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                notifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            } else {
                val intent = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
                    putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
                }
                startActivity(intent)
            }
        }
        notifStatus = nStatus
        root.addView(notifCard)

        launchButton = makePrimaryButton("Start Floating Controller") {
            FloatingControllerService.start(this)
        }
        val stopButton = makeSecondaryButton("Stop Controller") {
            FloatingControllerService.stop(this)
        }
        val settingsButton = makeSecondaryButton("Customize Touchpad") {
            startActivity(Intent(this, SettingsActivity::class.java))
        }

        root.addView(launchButton)
        root.addView(stopButton)
        root.addView(settingsButton)

        return ScrollView(this).apply { addView(root) }
    }

    private fun refreshPermissionStates() {
        val hasOverlay = Settings.canDrawOverlays(this)
        val hasAccess = OmegaAccessibilityService.isEnabledInSettings(this)
        val hasNotif = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else true

        overlayStatus.text = if (hasOverlay) "Granted" else "Action needed"
        overlayStatus.setTextColor(Color.parseColor(if (hasOverlay) "#60A5FA" else "#F07178"))

        accessStatus.text = if (hasAccess) "Enabled" else "Action needed"
        accessStatus.setTextColor(Color.parseColor(if (hasAccess) "#60A5FA" else "#F07178"))

        notifStatus.text = when {
            hasNotif -> "Granted"
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU -> "Action needed (Android 13+)"
            else -> "Not required on this Android version"
        }
        notifStatus.setTextColor(Color.parseColor(if (hasNotif) "#60A5FA" else "#F07178"))

        launchButton.isEnabled = hasOverlay && hasAccess
        launchButton.alpha = if (launchButton.isEnabled) 1f else 0.45f
    }

    private fun permissionCard(
        title: String,
        desc: String,
        actionLabel: String,
        onAction: () -> Unit
    ): Pair<LinearLayout, TextView> {
        val pad = ScreenBounds.dp(this, 16)
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(pad, pad, pad, pad)
            background = GradientDrawable().apply {
                cornerRadius = ScreenBounds.dp(context, 18).toFloat()
                setColor(Color.parseColor("#12151E"))
                setStroke(ScreenBounds.dp(context, 1f), Color.argb(36, 255, 255, 255))
            }
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = ScreenBounds.dp(context, 14) }
        }
        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val titleView = TextView(this).apply {
            text = title
            setTextColor(Color.parseColor("#EEF1F7"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        val statusView = TextView(this).apply {
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
        }
        header.addView(titleView)
        header.addView(statusView)

        val descView = TextView(this).apply {
            text = desc
            setTextColor(Color.parseColor("#9AA3B8"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            setPadding(0, ScreenBounds.dp(context, 6), 0, ScreenBounds.dp(context, 12))
        }
        val btn = makeSecondaryButton(actionLabel, onAction)
        card.addView(header)
        card.addView(descView)
        card.addView(btn)
        return card to statusView
    }

    private fun makePrimaryButton(label: String, onClick: () -> Unit): Button =
        Button(this).apply {
            text = label
            isAllCaps = false
            setTextColor(Color.WHITE)
            background = GradientDrawable().apply {
                cornerRadius = ScreenBounds.dp(context, 14).toFloat()
                setColor(Color.parseColor("#3B82F6"))
            }
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                ScreenBounds.dp(context, 48)
            ).apply { bottomMargin = ScreenBounds.dp(context, 10) }
            setOnClickListener { onClick() }
        }

    private fun makeSecondaryButton(label: String, onClick: () -> Unit): Button =
        Button(this).apply {
            text = label
            isAllCaps = false
            setTextColor(Color.parseColor("#EEF1F7"))
            background = GradientDrawable().apply {
                cornerRadius = ScreenBounds.dp(context, 12).toFloat()
                setColor(Color.argb(26, 255, 255, 255))
                setStroke(ScreenBounds.dp(context, 1f), Color.argb(36, 255, 255, 255))
            }
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                ScreenBounds.dp(context, 44)
            ).apply { bottomMargin = ScreenBounds.dp(context, 8) }
            setOnClickListener { onClick() }
        }
}
