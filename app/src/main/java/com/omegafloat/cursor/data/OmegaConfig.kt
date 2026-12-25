package com.omegafloat.cursor.data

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
    val autoFadeEnabled: Boolean = false,
    val autoFadeOpacityPercent: Int = 35,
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
