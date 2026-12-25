package com.omegafloat.cursor.ui.overlay

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.ImageView
import com.omegafloat.cursor.data.OmegaConfig
import com.omegafloat.cursor.data.OmegaTheme
import com.omegafloat.cursor.util.ScreenBounds
import kotlin.math.hypot

@SuppressLint("ViewConstructor", "ClickableViewAccessibility")
class PowerBubbleOverlay(
    context: Context,
    private val onTap: () -> Unit,
    private val onDragged: (Int, Int) -> Unit
) : FrameLayout(context) {

    private val iconView = ImageView(context)
    private val bgDrawable = GradientDrawable()
    private val handler = Handler(Looper.getMainLooper())
    private val wm = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager

    private var theme = OmegaTheme.ELECTRIC_BLUE
    private var haptics = true
    private var isControllerActive = true

    private var isDragging = false
    private var downRawX = 0f
    private var downRawY = 0f
    private var startParamX = 0
    private var startParamY = 0
    private var longPressRunnable: Runnable? = null

    init {
        bgDrawable.shape = GradientDrawable.OVAL
        background = bgDrawable

        iconView.setImageResource(android.R.drawable.ic_lock_power_off)
        iconView.setColorFilter(Color.WHITE)
        val iconSize = ScreenBounds.dp(context, 24)
        addView(iconView, LayoutParams(iconSize, iconSize, Gravity.CENTER))

        elevation = ScreenBounds.dp(context, 8).toFloat()
        setupTouch()
        render()
    }

    fun applyConfig(cfg: OmegaConfig) {
        theme = cfg.theme
        haptics = cfg.hapticsEnabled
        alpha = (cfg.bubbleOpacityPercent / 100f).coerceIn(0.10f, 1.0f)
        val iconSize = (ScreenBounds.dp(context, cfg.bubbleSizeDp) * 0.42f).toInt()
        iconView.layoutParams = LayoutParams(iconSize, iconSize, Gravity.CENTER)
        render()
    }

    fun setActiveState(active: Boolean) {
        isControllerActive = active
        render()
    }

    private fun render() {
        bgDrawable.setColor(theme.shellFill)
        val strokeColor = if (isControllerActive) theme.primaryAccent else Color.argb(95, 255, 255, 255)
        bgDrawable.setStroke(ScreenBounds.dp(context, 1.6f), strokeColor)
        iconView.setColorFilter(if (isControllerActive) theme.primaryAccent else Color.WHITE)
    }

    private fun setupTouch() {
        setOnTouchListener { _, event ->
            val lp = layoutParams as? WindowManager.LayoutParams ?: return@setOnTouchListener false
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    isDragging = false
                    downRawX = event.rawX
                    downRawY = event.rawY
                    startParamX = lp.x
                    startParamY = lp.y

                    val r = Runnable {
                        isDragging = true
                        if (haptics) performHapticFeedback(HapticFeedbackConstants.LONG_PRESS)
                        animate().scaleX(1.08f).scaleY(1.08f).setDuration(120).start()
                    }
                    longPressRunnable = r
                    handler.postDelayed(r, 280L)
                    true
                }

                MotionEvent.ACTION_MOVE -> {
                    val dx = event.rawX - downRawX
                    val dy = event.rawY - downRawY
                    if (!isDragging && hypot(dx, dy) > ScreenBounds.dp(context, 14)) {
                        longPressRunnable?.let(handler::removeCallbacks)
                        isDragging = true
                    }
                    if (isDragging) {
                        val bounds = ScreenBounds.get(context)
                        lp.x = ScreenBounds.clampX((startParamX + dx).toInt(), width, bounds)
                        lp.y = ScreenBounds.clampY((startParamY + dy).toInt(), height, bounds)
                        wm.updateViewLayout(this, lp)
                    }
                    true
                }

                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    longPressRunnable?.let(handler::removeCallbacks)
                    animate().scaleX(1f).scaleY(1f).setDuration(120).start()
                    if (isDragging) {
                        onDragged(lp.x, lp.y)
                    } else if (event.actionMasked == MotionEvent.ACTION_UP) {
                        if (haptics) performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP)
                        onTap()
                    }
                    true
                }

                else -> false
            }
        }
    }
}
