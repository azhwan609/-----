package com.omegafloat.cursor.ui.overlay

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.util.TypedValue
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.TextView
import com.omegafloat.cursor.data.OmegaConfig
import com.omegafloat.cursor.util.ScreenBounds
import kotlin.math.hypot

@SuppressLint("ViewConstructor", "ClickableViewAccessibility")
class FloatingClickOverlay(
    context: Context,
    private val onClick: () -> Unit,
    private val onLongPressClick: () -> Unit,
    private val onInteraction: () -> Unit,
    private val onDragged: (Int, Int) -> Unit
) : FrameLayout(context) {

    private val label = TextView(context)
    private val bgDrawable = GradientDrawable()
    private val handler = Handler(Looper.getMainLooper())
    private val wm = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager

    private var haptics = true
    private var detached = false
    private var downRawX = 0f
    private var downRawY = 0f
    private var startX = 0
    private var startY = 0
    private var dragging = false
    private var longPressRunnable: Runnable? = null

    init {
        bgDrawable.cornerRadius = ScreenBounds.dp(context, 14).toFloat()
        background = bgDrawable

        label.text = "CLICK"
        label.setTextColor(Color.WHITE)
        label.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
        label.gravity = Gravity.CENTER
        label.letterSpacing = 0.08f
        addView(label, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
        elevation = ScreenBounds.dp(context, 6).toFloat()

        setupTouch()
    }

    fun applyConfig(cfg: OmegaConfig) {
        haptics = cfg.hapticsEnabled
        detached = cfg.clickButtonDetached
        alpha = (cfg.touchpadOpacityPercent / 100f).coerceIn(0.10f, 1f)
        bgDrawable.setColor(Color.argb(225, 22, 24, 34))
        bgDrawable.setStroke(ScreenBounds.dp(context, 1.5f), cfg.theme.clickAccent)
        label.setTextColor(Color.WHITE)
    }

    private fun setupTouch() {
        setOnTouchListener { _, event ->
            val lp = layoutParams as? WindowManager.LayoutParams ?: return@setOnTouchListener false
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    onInteraction()
                    dragging = false
                    downRawX = event.rawX
                    downRawY = event.rawY
                    startX = lp.x
                    startY = lp.y
                    animate().scaleX(0.94f).scaleY(0.94f).setDuration(90).start()
                    val r = Runnable {
                        if (!detached) {
                            if (haptics) performHapticFeedback(HapticFeedbackConstants.LONG_PRESS)
                            onLongPressClick()
                        }
                    }
                    longPressRunnable = r
                    handler.postDelayed(r, 420L)
                    true
                }

                MotionEvent.ACTION_MOVE -> {
                    onInteraction()
                    if (detached) {
                        val dx = event.rawX - downRawX
                        val dy = event.rawY - downRawY
                        if (hypot(dx, dy) > ScreenBounds.dp(context, 10)) {
                            dragging = true
                            longPressRunnable?.let(handler::removeCallbacks)
                            val bounds = ScreenBounds.get(context)
                            lp.x = ScreenBounds.clampX((startX + dx).toInt(), width, bounds)
                            lp.y = ScreenBounds.clampY((startY + dy).toInt(), height, bounds)
                            wm.updateViewLayout(this, lp)
                        }
                    }
                    true
                }

                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    longPressRunnable?.let(handler::removeCallbacks)
                    animate().scaleX(1f).scaleY(1f).setDuration(100).start()
                    if (dragging) {
                        onDragged(lp.x, lp.y)
                    } else if (event.actionMasked == MotionEvent.ACTION_UP) {
                        if (haptics) performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP)
                        onClick()
                    }
                    true
                }

                else -> false
            }
        }
    }
}
