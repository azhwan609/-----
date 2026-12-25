package com.omegafloat.cursor.data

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
        touchpadWidthDp = prefs.getInt("pad_width_dp", 276).coerceIn(160, 400),
        touchpadHeightDp = prefs.getInt("pad_height_dp", 276).coerceIn(160, 400),
        touchpadOpacityPercent = prefs.getInt("pad_opacity", 92).coerceIn(10, 100),
        autoFadeEnabled = prefs.getBoolean("auto_fade_enabled", false),
        autoFadeOpacityPercent = prefs.getInt("auto_fade_opacity", 35).coerceIn(10, 60),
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
            .putBoolean("auto_fade_enabled", c.autoFadeEnabled)
            .putInt("auto_fade_opacity", c.autoFadeOpacityPercent)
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
