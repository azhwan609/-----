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
import android.view.View
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import com.omegafloat.cursor.data.Handedness
import com.omegafloat.cursor.data.OmegaConfig
import com.omegafloat.cursor.data.OmegaTheme
import com.omegafloat.cursor.util.ScreenBounds
import kotlin.math.hypot

@SuppressLint("ViewConstructor", "ClickableViewAccessibility")
class TouchpadOverlayView(
    context: Context,
    private val listener: Listener
) : FrameLayout(context) {

    interface Listener {
        fun onInteraction()
        fun onCursorDelta(dx: Float, dy: Float)
        fun onTap()
        fun onDoubleTap()
        fun onLongPress()
        fun onToggleDragMode()
        fun onCenterCursor()
        fun onScrollStart(directionY: Int)
        fun onScrollStop()
        fun onBack()
        fun onHome()
        fun onRecents()
        fun onOpenSettings()
        fun onWindowDragged(dx: Float, dy: Float)
    }

    private val shellDrawable = GradientDrawable()
    private val rootColumn = LinearLayout(context).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER
    }

    private val handler = Handler(Looper.getMainLooper())
    private var currentConfig = OmegaConfig()

    private var lastTouchX = 0f
    private var lastTouchY = 0f
    private var downTime = 0L
    private var downX = 0f
    private var downY = 0f
    private var lastTapUpTime = 0L
    private var padMoved = false
    private var longPressRunnable: Runnable? = null

    init {
        val pad = ScreenBounds.dp(context, 10)
        setPadding(pad, pad, pad, pad)
        shellDrawable.cornerRadius = ScreenBounds.dp(context, 24).toFloat()
        background = shellDrawable
        elevation = ScreenBounds.dp(context, 12).toFloat()

        addView(rootColumn, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
        rebuildLayout(currentConfig)
    }

    fun applyConfig(cfg: OmegaConfig) {
        val rebuild = cfg.theme != currentConfig.theme || cfg.handedness != currentConfig.handedness
        currentConfig = cfg
        alpha = (cfg.touchpadOpacityPercent / 100f).coerceIn(0.10f, 1.0f)

        shellDrawable.setColor(cfg.theme.shellFill)
        shellDrawable.setStroke(ScreenBounds.dp(context, 1.25f), cfg.theme.rimColor)

        if (rebuild) rebuildLayout(cfg)
    }

    private fun rebuildLayout(cfg: OmegaConfig) {
        rootColumn.removeAllViews()
        val gap = ScreenBounds.dp(context, 6)
        val isLeft = cfg.handedness == Handedness.LEFT
        val theme = cfg.theme

        // TOP ROW: Settings | << (Move Left) | >> (Move Right) | Dedicated CLICK
        val topRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                ScreenBounds.dp(context, 42)
            ).apply { bottomMargin = gap }
        }
        val btnSettings = makeKey("⚙", theme, isDragHandle = true) { listener.onOpenSettings() }
        val btnLeft = makeKey("«", theme) { listener.onCursorDelta(-28f, 0f) }
        val btnRight = makeKey("»", theme) { listener.onCursorDelta(28f, 0f) }
        val btnClick = makeAccentKey("CLICK", theme.clickAccent) { listener.onTap() }

        val topItems = if (isLeft) listOf(
            btnClick to 1f, btnLeft to 1.4f, btnRight to 1.4f, btnSettings to 1f
        ) else listOf(
            btnSettings to 1f, btnLeft to 1.4f, btnRight to 1.4f, btnClick to 1f
        )
        topItems.forEachIndexed { idx, (view, weight) ->
            topRow.addView(view, rowParams(weight, if (idx < topItems.lastIndex) gap else 0))
        }
        rootColumn.addView(topRow)

        // MIDDLE: Side strips + large central touch surface
        val midRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                0,
                1f
            ).apply { bottomMargin = gap }
        }

        val leftRail = makeVerticalRail(
            topView = makeKey("◉", theme) { listener.onCenterCursor() },
            bottomView = makeHoldScrollKey("⌄", theme, directionY = 1),
            gap = gap
        )
        val rightRail = makeVerticalRail(
            topView = makeHoldScrollKey("«", theme, directionY = -1, rotateUp = true),
            bottomView = makeHoldScrollKey("»", theme, directionY = 1, rotateDown = true),
            gap = gap
        )
        val trackpad = makeTouchSurface(theme)

        if (isLeft) {
            midRow.addView(rightRail, midSideParams(gap, marginEnd = true))
            midRow.addView(trackpad, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT, 1f).apply {
                marginEnd = gap
            })
            midRow.addView(leftRail, midSideParams(gap, marginEnd = false))
        } else {
            midRow.addView(leftRail, midSideParams(gap, marginEnd = true))
            midRow.addView(trackpad, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT, 1f).apply {
                marginEnd = gap
            })
            midRow.addView(rightRail, midSideParams(gap, marginEnd = false))
        }
        rootColumn.addView(midRow)

        // BOTTOM ROW: Gesture/Drag toggle | Back | Home | Recent Apps
        val botRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                ScreenBounds.dp(context, 42)
            )
        }
        val btnGesture = makeKey("✋", theme) { listener.onToggleDragMode() }
        val btnBack = makeKey("↩", theme) { listener.onBack() }
        val btnHome = makeKey("⌂", theme) { listener.onHome() }
        val btnRecents = makeKey("▢", theme) { listener.onRecents() }

        val botItems = if (isLeft) listOf(btnRecents, btnHome, btnBack, btnGesture)
        else listOf(btnGesture, btnBack, btnHome, btnRecents)

        botItems.forEachIndexed { idx, view ->
            botRow.addView(view, rowParams(1f, if (idx < botItems.lastIndex) gap else 0))
        }
        rootColumn.addView(botRow)
    }

    private fun makeTouchSurface(theme: OmegaTheme): View {
        val surface = FrameLayout(context)
        val bg = GradientDrawable().apply {
            cornerRadius = ScreenBounds.dp(context, 16).toFloat()
            setColor(theme.padSurface)
            setStroke(ScreenBounds.dp(context, 1f), theme.rimColor)
        }
        surface.background = bg

        surface.setOnTouchListener { _, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    listener.onInteraction()
                    lastTouchX = event.x
                    lastTouchY = event.y
                    downX = event.x
                    downY = event.y
                    downTime = System.currentTimeMillis()
                    padMoved = false
                    val r = Runnable {
                        if (!padMoved) {
                            haptic()
                            listener.onLongPress()
                        }
                    }
                    longPressRunnable = r
                    handler.postDelayed(r, 480L)
                    true
                }

                MotionEvent.ACTION_MOVE -> {
                    val dx = event.x - lastTouchX
                    val dy = event.y - lastTouchY
                    lastTouchX = event.x
                    lastTouchY = event.y
                    if (hypot(event.x - downX, event.y - downY) > ScreenBounds.dp(context, 8)) {
                        padMoved = true
                        longPressRunnable?.let(handler::removeCallbacks)
                    }
                    listener.onCursorDelta(dx, dy)
                    true
                }

                MotionEvent.ACTION_UP -> {
                    longPressRunnable?.let(handler::removeCallbacks)
                    val elapsed = System.currentTimeMillis() - downTime
                    if (!padMoved && elapsed < 360L) {
                        val now = System.currentTimeMillis()
                        if (now - lastTapUpTime < 260L) {
                            listener.onDoubleTap()
                            lastTapUpTime = 0L
                        } else {
                            listener.onTap()
                            lastTapUpTime = now
                        }
                    }
                    true
                }

                MotionEvent.ACTION_CANCEL -> {
                    longPressRunnable?.let(handler::removeCallbacks)
                    true
                }

                else -> false
            }
        }
        return surface
    }

    private fun makeVerticalRail(topView: View, bottomView: View, gap: Int): LinearLayout =
        LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            addView(topView, LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f
            ).apply { bottomMargin = gap })
            addView(bottomView, LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f
            ))
        }

    private fun makeKey(
        symbol: String,
        theme: OmegaTheme,
        isDragHandle: Boolean = false,
        onClick: () -> Unit
    ): TextView = TextView(context).apply {
        text = symbol
        gravity = Gravity.CENTER
        setTextColor(theme.iconTint)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
        background = GradientDrawable().apply {
            cornerRadius = ScreenBounds.dp(context, 12).toFloat()
            setColor(Color.argb(38, 255, 255, 255))
            setStroke(ScreenBounds.dp(context, 1f), Color.argb(34, 255, 255, 255))
        }
        var dragDownX = 0f
        var dragDownY = 0f
        var dragged = false
        setOnTouchListener { _, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    listener.onInteraction()
                    dragDownX = event.rawX
                    dragDownY = event.rawY
                    dragged = false
                    animate().scaleX(0.93f).scaleY(0.93f).setDuration(90).start()
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    if (isDragHandle) {
                        val dx = event.rawX - dragDownX
                        val dy = event.rawY - dragDownY
                        if (hypot(dx, dy) > 6f) {
                            dragged = true
                            listener.onWindowDragged(dx, dy)
                            dragDownX = event.rawX
                            dragDownY = event.rawY
                        }
                    }
                    true
                }
                MotionEvent.ACTION_UP -> {
                    animate().scaleX(1f).scaleY(1f).setDuration(100).start()
                    if (!dragged) {
                        haptic()
                        onClick()
                    }
                    true
                }
                MotionEvent.ACTION_CANCEL -> {
                    animate().scaleX(1f).scaleY(1f).setDuration(100).start()
                    true
                }
                else -> false
            }
        }
    }

    private fun makeHoldScrollKey(
        symbol: String,
        theme: OmegaTheme,
        directionY: Int,
        rotateUp: Boolean = false,
        rotateDown: Boolean = false
    ): TextView = TextView(context).apply {
        text = symbol
        rotation = when {
            rotateUp -> 90f
            rotateDown -> 90f
            else -> 0f
        }
        gravity = Gravity.CENTER
        setTextColor(theme.primaryAccent)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
        background = GradientDrawable().apply {
            cornerRadius = ScreenBounds.dp(context, 12).toFloat()
            setColor(Color.argb(30, 139, 92, 246))
            setStroke(ScreenBounds.dp(context, 1f), theme.rimColor)
        }
        setOnTouchListener { _, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    listener.onInteraction()
                    haptic()
                    animate().scaleX(0.93f).scaleY(0.93f).setDuration(90).start()
                    listener.onScrollStart(directionY)
                    true
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    animate().scaleX(1f).scaleY(1f).setDuration(100).start()
                    listener.onScrollStop()
                    true
                }
                else -> false
            }
        }
    }

    private fun makeAccentKey(symbol: String, accent: Int, onClick: () -> Unit): TextView =
        TextView(context).apply {
            text = symbol
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 17f)
            background = GradientDrawable().apply {
                cornerRadius = ScreenBounds.dp(context, 12).toFloat()
                setColor(Color.argb(72, Color.red(accent), Color.green(accent), Color.blue(accent)))
                setStroke(ScreenBounds.dp(context, 1.25f), accent)
            }
            setOnClickListener {
                haptic()
                onClick()
            }
        }

    private fun rowParams(weight: Float, marginEndPx: Int): LinearLayout.LayoutParams =
        LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT, weight).apply {
            marginEnd = marginEndPx
        }

    private fun midSideParams(gap: Int, marginEnd: Boolean): LinearLayout.LayoutParams =
        LinearLayout.LayoutParams(ScreenBounds.dp(context, 44), LinearLayout.LayoutParams.MATCH_PARENT).apply {
            if (marginEnd) this.marginEnd = gap
        }

    private fun haptic() {
        if (currentConfig.hapticsEnabled) {
            performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP)
        }
    }
}
