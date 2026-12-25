import type { AndroidProjectFile } from './types';

export const kotlinCoreFiles: AndroidProjectFile[] = [
  {
    path: 'app/src/main/java/com/omegafloat/cursor/data/OmegaConfig.kt',
    language: 'kotlin',
    group: 'Core & Data',
    summary: 'Immutable configuration model, themes (Blue / Violet / Monochrome), handedness, click modes, and palette tokens.',
    content: `package com.omegafloat.cursor.data

import android.graphics.Color

enum class OmegaTheme(
    val id: String,
    val label: String,
    val primaryAccent: Int,
    val secondaryAccent: Int,
    val clickAccent: Int,
    val iconTint: Int,
    val padSurface: Int,
    val shellFill: Int,
    val rimColor: Int
) {
    ELECTRIC_BLUE(
        id = "blue",
        label = "Electric Blue",
        primaryAccent = Color.parseColor("#60A5FA"),
        secondaryAccent = Color.parseColor("#818CF8"),
        clickAccent = Color.parseColor("#F07178"),
        iconTint = Color.parseColor("#F1F5F9"),
        padSurface = Color.parseColor("#D6141B29"),
        shellFill = Color.parseColor("#DF0E121B"),
        rimColor = Color.parseColor("#6660A5FA")
    ),
    VIOLET(
        id = "violet",
        label = "Violet",
        primaryAccent = Color.parseColor("#A78BFA"),
        secondaryAccent = Color.parseColor("#60A5FA"),
        clickAccent = Color.parseColor("#F07178"),
        iconTint = Color.parseColor("#F5F3FF"),
        padSurface = Color.parseColor("#D6181427"),
        shellFill = Color.parseColor("#DF110E1A"),
        rimColor = Color.parseColor("#66A78BFA")
    ),
    MONOCHROME(
        id = "mono",
        label = "Monochrome",
        primaryAccent = Color.parseColor("#E2E8F0"),
        secondaryAccent = Color.parseColor("#94A3B8"),
        clickAccent = Color.parseColor("#CBD5E1"),
        iconTint = Color.parseColor("#F8FAFC"),
        padSurface = Color.parseColor("#D815171C"),
        shellFill = Color.parseColor("#E00D0F13"),
        rimColor = Color.parseColor("#44FFFFFF")
    );

    companion object {
        fun fromId(id: String?): OmegaTheme =
            entries.firstOrNull { it.id == id } ?: ELECTRIC_BLUE
    }
}

enum class Handedness(val id: String) {
    RIGHT("right"),
    LEFT("left");

    companion object {
        fun fromId(id: String?): Handedness =
            entries.firstOrNull { it.id == id } ?: RIGHT
    }
}

enum class ClickMode(val id: String) {
    SINGLE("single"),
    DOUBLE("double"),
    LONG_PRESS("long_press"),
    DRAG("drag");

    companion object {
        fun fromId(id: String?): ClickMode =
            entries.firstOrNull { it.id == id } ?: SINGLE
    }
}

data class OmegaConfig(
    val bubbleSizeDp: Int = 58,
    val bubbleOpacityPercent: Int = 90,
    val touchpadWidthDp: Int = 276,
    val touchpadHeightDp: Int = 276,
    val touchpadOpacityPercent: Int = 92,
    val cursorSpeed: Float = 1.35f,
    val cursorSensitivity: Float = 1.25f,
    val scrollStepPx: Int = 420,
    val animationIntensity: Float = 0.85f,
    val theme: OmegaTheme = OmegaTheme.ELECTRIC_BLUE,
    val handedness: Handedness = Handedness.RIGHT,
    val hideInLandscape: Boolean = false,
    val minimizeOnKeyboard: Boolean = true,
    val autoHideSeconds: Int = 0,
    val clickButtonDetached: Boolean = false,
    val clickMode: ClickMode = ClickMode.SINGLE,
    val hapticsEnabled: Boolean = true,
    val bubbleXPortrait: Int = -1,
    val bubbleYPortrait: Int = -1,
    val bubbleXLandscape: Int = -1,
    val bubbleYLandscape: Int = -1,
    val padXPortrait: Int = -1,
    val padYPortrait: Int = -1,
    val padXLandscape: Int = -1,
    val padYLandscape: Int = -1,
    val clickXPortrait: Int = -1,
    val clickYPortrait: Int = -1,
    val clickXLandscape: Int = -1,
    val clickYLandscape: Int = -1
)
`,
  },
  {
    path: 'app/src/main/java/com/omegafloat/cursor/data/OmegaPreferences.kt',
    language: 'kotlin',
    group: 'Core & Data',
    summary: 'Persistent SharedPreferences store backed by StateFlow so setting edits apply live to overlays.',
    content: `package com.omegafloat.cursor.data

import android.content.Context
import android.content.SharedPreferences
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

class OmegaPreferences(context: Context) {

    private val prefs: SharedPreferences =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    private val _config = MutableStateFlow(readConfig())
    val config: StateFlow<OmegaConfig> = _config.asStateFlow()

    private val listener = SharedPreferences.OnSharedPreferenceChangeListener { _, _ ->
        _config.value = readConfig()
    }

    init {
        prefs.registerOnSharedPreferenceChangeListener(listener)
    }

    fun release() {
        prefs.unregisterOnSharedPreferenceChangeListener(listener)
    }

    fun update(transform: (OmegaConfig) -> OmegaConfig) {
        val next = transform(_config.value)
        writeConfig(next)
        _config.value = next
    }

    fun resetDefaults() {
        prefs.edit().clear().apply()
        val defaults = OmegaConfig()
        writeConfig(defaults)
        _config.value = defaults
    }

    private fun readConfig(): OmegaConfig = OmegaConfig(
        bubbleSizeDp = prefs.getInt("bubble_size_dp", 58).coerceIn(40, 96),
        bubbleOpacityPercent = prefs.getInt("bubble_opacity", 90).coerceIn(10, 100),
        touchpadWidthDp = prefs.getInt("pad_width_dp", 276).coerceIn(220, 380),
        touchpadHeightDp = prefs.getInt("pad_height_dp", 276).coerceIn(220, 380),
        touchpadOpacityPercent = prefs.getInt("pad_opacity", 92).coerceIn(25, 100),
        cursorSpeed = prefs.getFloat("cursor_speed", 1.35f).coerceIn(0.4f, 3.0f),
        cursorSensitivity = prefs.getFloat("cursor_sensitivity", 1.25f).coerceIn(0.4f, 3.0f),
        scrollStepPx = prefs.getInt("scroll_step_px", 420).coerceIn(180, 900),
        animationIntensity = prefs.getFloat("animation_intensity", 0.85f).coerceIn(0.0f, 1.5f),
        theme = OmegaTheme.fromId(prefs.getString("theme_id", OmegaTheme.ELECTRIC_BLUE.id)),
        handedness = Handedness.fromId(prefs.getString("handedness", Handedness.RIGHT.id)),
        hideInLandscape = prefs.getBoolean("hide_in_landscape", false),
        minimizeOnKeyboard = prefs.getBoolean("minimize_on_keyboard", true),
        autoHideSeconds = prefs.getInt("auto_hide_seconds", 0).coerceIn(0, 60),
        clickButtonDetached = prefs.getBoolean("click_detached", false),
        clickMode = ClickMode.fromId(prefs.getString("click_mode", ClickMode.SINGLE.id)),
        hapticsEnabled = prefs.getBoolean("haptics_enabled", true),
        bubbleXPortrait = prefs.getInt("bubble_x_p", -1),
        bubbleYPortrait = prefs.getInt("bubble_y_p", -1),
        bubbleXLandscape = prefs.getInt("bubble_x_l", -1),
        bubbleYLandscape = prefs.getInt("bubble_y_l", -1),
        padXPortrait = prefs.getInt("pad_x_p", -1),
        padYPortrait = prefs.getInt("pad_y_p", -1),
        padXLandscape = prefs.getInt("pad_x_l", -1),
        padYLandscape = prefs.getInt("pad_y_l", -1),
        clickXPortrait = prefs.getInt("click_x_p", -1),
        clickYPortrait = prefs.getInt("click_y_p", -1),
        clickXLandscape = prefs.getInt("click_x_l", -1),
        clickYLandscape = prefs.getInt("click_y_l", -1)
    )

    private fun writeConfig(c: OmegaConfig) {
        prefs.edit()
            .putInt("bubble_size_dp", c.bubbleSizeDp)
            .putInt("bubble_opacity", c.bubbleOpacityPercent)
            .putInt("pad_width_dp", c.touchpadWidthDp)
            .putInt("pad_height_dp", c.touchpadHeightDp)
            .putInt("pad_opacity", c.touchpadOpacityPercent)
            .putFloat("cursor_speed", c.cursorSpeed)
            .putFloat("cursor_sensitivity", c.cursorSensitivity)
            .putInt("scroll_step_px", c.scrollStepPx)
            .putFloat("animation_intensity", c.animationIntensity)
            .putString("theme_id", c.theme.id)
            .putString("handedness", c.handedness.id)
            .putBoolean("hide_in_landscape", c.hideInLandscape)
            .putBoolean("minimize_on_keyboard", c.minimizeOnKeyboard)
            .putInt("auto_hide_seconds", c.autoHideSeconds)
            .putBoolean("click_detached", c.clickButtonDetached)
            .putString("click_mode", c.clickMode.id)
            .putBoolean("haptics_enabled", c.hapticsEnabled)
            .putInt("bubble_x_p", c.bubbleXPortrait)
            .putInt("bubble_y_p", c.bubbleYPortrait)
            .putInt("bubble_x_l", c.bubbleXLandscape)
            .putInt("bubble_y_l", c.bubbleYLandscape)
            .putInt("pad_x_p", c.padXPortrait)
            .putInt("pad_y_p", c.padYPortrait)
            .putInt("pad_x_l", c.padXLandscape)
            .putInt("pad_y_l", c.padYLandscape)
            .putInt("click_x_p", c.clickXPortrait)
            .putInt("click_y_p", c.clickYPortrait)
            .putInt("click_x_l", c.clickXLandscape)
            .putInt("click_y_l", c.clickYLandscape)
            .apply()
    }

    companion object {
        private const val PREFS_NAME = "omega_float_prefs"

        @Volatile
        private var instance: OmegaPreferences? = null

        fun get(context: Context): OmegaPreferences =
            instance ?: synchronized(this) {
                instance ?: OmegaPreferences(context).also { instance = it }
            }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/omegafloat/cursor/util/ScreenBounds.kt',
    language: 'kotlin',
    group: 'Core & Data',
    summary: 'Cross-API screen metrics, dp-to-px helpers, and strict boundary clamping for floating windows.',
    content: `package com.omegafloat.cursor.util

import android.content.Context
import android.content.res.Configuration
import android.graphics.Point
import android.os.Build
import android.util.DisplayMetrics
import android.view.WindowManager

data class DisplayBounds(
    val widthPx: Int,
    val heightPx: Int,
    val isLandscape: Boolean
)

object ScreenBounds {

    fun dp(context: Context, dpValue: Number): Int =
        (dpValue.toFloat() * context.resources.displayMetrics.density).toInt()

    fun get(context: Context): DisplayBounds {
        val wm = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
        val isLandscape =
            context.resources.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE

        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val bounds = wm.currentWindowMetrics.bounds
            DisplayBounds(bounds.width(), bounds.height(), isLandscape)
        } else {
            @Suppress("DEPRECATION")
            val point = Point()
            @Suppress("DEPRECATION")
            wm.defaultDisplay.getRealSize(point)
            DisplayBounds(point.x, point.y, isLandscape)
        }
    }

    fun clampX(x: Int, viewWidth: Int, bounds: DisplayBounds, marginPx: Int = 0): Int {
        val max = (bounds.widthPx - viewWidth - marginPx).coerceAtLeast(marginPx)
        return x.coerceIn(marginPx, max)
    }

    fun clampY(y: Int, viewHeight: Int, bounds: DisplayBounds, marginPx: Int = 0): Int {
        val max = (bounds.heightPx - viewHeight - marginPx).coerceAtLeast(marginPx)
        return y.coerceIn(marginPx, max)
    }

    fun density(context: Context): Float =
        context.resources.displayMetrics.density.coerceAtLeast(1f)

    fun metrics(context: Context): DisplayMetrics =
        context.resources.displayMetrics
}
`,
  },
];
