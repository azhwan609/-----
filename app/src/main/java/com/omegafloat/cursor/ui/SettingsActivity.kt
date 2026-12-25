package com.omegafloat.cursor.ui

import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.util.TypedValue
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.Switch
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import com.omegafloat.cursor.data.Handedness
import com.omegafloat.cursor.data.OmegaPreferences
import com.omegafloat.cursor.data.OmegaTheme
import com.omegafloat.cursor.util.ScreenBounds

class SettingsActivity : AppCompatActivity() {

    private lateinit var prefs: OmegaPreferences

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = OmegaPreferences.get(this)
        setContentView(buildScreen())
    }

    private fun buildScreen(): ScrollView {
        val cfg = prefs.config.value
        val pad = ScreenBounds.dp(this, 20)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#090B10"))
            setPadding(pad, pad * 2, pad, pad * 2)
        }

        val header = TextView(this).apply {
            text = "Touchpad Customize"
            setTextColor(Color.parseColor("#EEF1F7"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 22f)
            setPadding(0, 0, 0, ScreenBounds.dp(context, 18))
        }
        root.addView(header)

        // Core toggles matching the layout blueprint
        root.addView(makeSwitch("Hide in landscape", "Hide touchpad when phone rotates to landscape", cfg.hideInLandscape) { checked ->
            prefs.update { it.copy(hideInLandscape = checked) }
        })
        root.addView(makeSwitch("Keyboard", "Minimize the touchpad when the keyboard opens", cfg.minimizeOnKeyboard) { checked ->
            prefs.update { it.copy(minimizeOnKeyboard = checked) }
        })
        root.addView(makeSwitch("Detached CLICK button", "Allow moving the CLICK button independently", cfg.clickButtonDetached) { checked ->
            prefs.update { it.copy(clickButtonDetached = checked) }
        })
        root.addView(makeSwitch("Left-handed layout", "Mirror side controls and navigation row", cfg.handedness == Handedness.LEFT) { checked ->
            prefs.update { it.copy(handedness = if (checked) Handedness.LEFT else Handedness.RIGHT) }
        })
        root.addView(makeSwitch("Auto-fade", "Fade the touchpad and docked CLICK after 2 seconds of inactivity", cfg.autoFadeEnabled) { checked ->
            prefs.update { it.copy(autoFadeEnabled = checked) }
        })

        // Sliders
        root.addView(makeSlider("Floating button size (dp)", 40, 96, cfg.bubbleSizeDp) { v ->
            prefs.update { it.copy(bubbleSizeDp = v) }
        })
        root.addView(makeSlider("Floating button opacity (%)", 10, 100, cfg.bubbleOpacityPercent) { v ->
            prefs.update { it.copy(bubbleOpacityPercent = v) }
        })
        root.addView(makeSlider("Touchpad width (dp)", 160, 400, cfg.touchpadWidthDp) { v ->
            prefs.update { it.copy(touchpadWidthDp = v) }
        })
        root.addView(makeSlider("Touchpad height (dp)", 160, 400, cfg.touchpadHeightDp) { v ->
            prefs.update { it.copy(touchpadHeightDp = v) }
        })
        root.addView(makeSlider("Touchpad opacity (%)", 10, 100, cfg.touchpadOpacityPercent) { v ->
            prefs.update { it.copy(touchpadOpacityPercent = v) }
        })
        root.addView(makeSlider("Auto-fade opacity (%)", 10, 60, cfg.autoFadeOpacityPercent) { v ->
            prefs.update { it.copy(autoFadeOpacityPercent = v) }
        })
        root.addView(makeSlider("Cursor speed (x10)", 4, 30, (cfg.cursorSpeed * 10).toInt()) { v ->
            prefs.update { it.copy(cursorSpeed = v / 10f) }
        })
        root.addView(makeSlider("Cursor sensitivity (x10)", 4, 30, (cfg.cursorSensitivity * 10).toInt()) { v ->
            prefs.update { it.copy(cursorSensitivity = v / 10f) }
        })
        root.addView(makeSlider("Animation intensity (%)", 0, 150, (cfg.animationIntensity * 100).toInt()) { v ->
            prefs.update { it.copy(animationIntensity = v / 100f) }
        })
        root.addView(makeSlider("Auto-hide timer (seconds, 0 = off)", 0, 60, cfg.autoHideSeconds) { v ->
            prefs.update { it.copy(autoHideSeconds = v) }
        })

        // Theme selector
        val themeLabel = TextView(this).apply {
            text = "Theme"
            setTextColor(Color.parseColor("#EEF1F7"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            setPadding(0, ScreenBounds.dp(context, 12), 0, ScreenBounds.dp(context, 8))
        }
        root.addView(themeLabel)

        val themeRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        OmegaTheme.entries.forEach { t ->
            val b = Button(this).apply {
                text = t.label
                isAllCaps = false
                setTextColor(Color.WHITE)
                background = GradientDrawable().apply {
                    cornerRadius = ScreenBounds.dp(context, 10).toFloat()
                    setColor(Color.parseColor("#1A1F2C"))
                    setStroke(ScreenBounds.dp(context, 1.5f), t.primaryAccent)
                }
                layoutParams = LinearLayout.LayoutParams(0, ScreenBounds.dp(context, 42), 1f).apply {
                    marginEnd = ScreenBounds.dp(context, 6)
                }
                setOnClickListener { prefs.update { it.copy(theme = t) } }
            }
            themeRow.addView(b)
        }
        root.addView(themeRow)

        val resetBtn = Button(this).apply {
            text = "Reset Defaults"
            isAllCaps = false
            setTextColor(Color.parseColor("#F07178"))
            background = GradientDrawable().apply {
                cornerRadius = ScreenBounds.dp(context, 12).toFloat()
                setColor(Color.argb(24, 240, 113, 120))
            }
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                ScreenBounds.dp(context, 44)
            ).apply { topMargin = ScreenBounds.dp(context, 20) }
            setOnClickListener {
                prefs.resetDefaults()
                recreate()
            }
        }
        root.addView(resetBtn)

        return ScrollView(this).apply { addView(root) }
    }

    private fun makeSwitch(title: String, desc: String, initial: Boolean, onChange: (Boolean) -> Unit): LinearLayout {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, ScreenBounds.dp(context, 10), 0, ScreenBounds.dp(context, 10))
        }
        val textCol = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        textCol.addView(TextView(this).apply {
            text = title
            setTextColor(Color.parseColor("#EEF1F7"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
        })
        textCol.addView(TextView(this).apply {
            text = desc
            setTextColor(Color.parseColor("#9AA3B8"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
        })
        val sw = Switch(this).apply {
            isChecked = initial
            setOnCheckedChangeListener { _, checked -> onChange(checked) }
        }
        row.addView(textCol)
        row.addView(sw)
        return row
    }

    private fun makeSlider(label: String, min: Int, max: Int, value: Int, onChange: (Int) -> Unit): LinearLayout {
        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(0, ScreenBounds.dp(context, 8), 0, ScreenBounds.dp(context, 8))
        }
        val tv = TextView(this).apply {
            text = "$label: $value"
            setTextColor(Color.parseColor("#EEF1F7"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
        }
        val bar = SeekBar(this).apply {
            this.max = max - min
            progress = (value - min).coerceIn(0, this.max)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                    val actual = min + progress
                    tv.text = "$label: $actual"
                    if (fromUser) onChange(actual)
                }
                override fun onStartTrackingTouch(seekBar: SeekBar?) {}
                override fun onStopTrackingTouch(seekBar: SeekBar?) {}
            })
        }
        col.addView(tv)
        col.addView(bar)
        return col
    }
}
