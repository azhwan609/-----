import type { AndroidProjectFile } from './types';

export const kotlinUiFiles: AndroidProjectFile[] = [
  {
    path: 'app/src/main/java/com/omegafloat/cursor/ui/overlay/CursorOverlayView.kt',
    language: 'kotlin',
    group: 'UI & Overlays',
    summary: 'Crisp hardware-accelerated pointer arrow rendered in a non-touchable overlay with restrained click ripple animation.',
    content: `package com.omegafloat.cursor.ui.overlay

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.view.View
import android.view.animation.DecelerateInterpolator
import com.omegafloat.cursor.data.OmegaTheme

class CursorOverlayView(context: Context) : View(context) {

    private var accentColor = OmegaTheme.ELECTRIC_BLUE.primaryAccent
    private var animationScale = 0.85f
    private var rippleProgress = 0f
    private var rippleColor = accentColor
    private var isDragging = false

    private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
        color = Color.WHITE
        setShadowLayer(6f, 0f, 3f, Color.argb(140, 0, 0, 0))
    }
    private val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 2.6f
        color = accentColor
        strokeJoin = Paint.Join.ROUND
    }
    private val ripplePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 3f
    }

    private val arrowPath = Path()
    private var animator: ValueAnimator? = null

    init {
        setLayerType(LAYER_TYPE_SOFTWARE, null)
    }

    fun applyTheme(theme: OmegaTheme, animationIntensity: Float) {
        accentColor = theme.primaryAccent
        animationScale = animationIntensity
        strokePaint.color = if (isDragging) theme.secondaryAccent else theme.primaryAccent
        invalidate()
    }

    fun setDragging(dragging: Boolean) {
        isDragging = dragging
        strokePaint.color = if (dragging) Color.parseColor("#C4B5FD") else accentColor
        invalidate()
    }

    fun pulseClick(color: Int) {
        if (animationScale <= 0.05f) return
        rippleColor = color
        animator?.cancel()
        animator = ValueAnimator.ofFloat(0f, 1f).apply {
            duration = (280L * (1.2f - animationScale * 0.35f)).toLong().coerceAtLeast(140L)
            interpolator = DecelerateInterpolator()
            addUpdateListener {
                rippleProgress = it.animatedValue as Float
                invalidate()
            }
            start()
        }
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val cx = width / 2f
        val cy = height / 2f

        if (rippleProgress > 0f && rippleProgress < 1f) {
            ripplePaint.color = rippleColor
            ripplePaint.alpha = ((1f - rippleProgress) * 210).toInt()
            val radius = 6f + rippleProgress * (width * 0.42f)
            canvas.drawCircle(cx, cy, radius, ripplePaint)
        }

        arrowPath.reset()
        arrowPath.moveTo(cx, cy)
        arrowPath.lineTo(cx, cy + 28f)
        arrowPath.lineTo(cx + 8f, cy + 21f)
        arrowPath.lineTo(cx + 15f, cy + 31f)
        arrowPath.lineTo(cx + 19f, cy + 28f)
        arrowPath.lineTo(cx + 12f, cy + 18f)
        arrowPath.lineTo(cx + 22f, cy + 18f)
        arrowPath.close()

        canvas.drawPath(arrowPath, fillPaint)
        canvas.drawPath(arrowPath, strokePaint)
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/omegafloat/cursor/ui/overlay/PowerBubbleOverlay.kt',
    language: 'kotlin',
    group: 'UI & Overlays',
    summary: 'Movable floating activation bubble: tap to show/hide touchpad, long-press to reposition, adjustable size & 10%–100% opacity.',
    content: `package com.omegafloat.cursor.ui.overlay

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
`,
  },
  {
    path: 'app/src/main/java/com/omegafloat/cursor/ui/overlay/FloatingClickOverlay.kt',
    language: 'kotlin',
    group: 'UI & Overlays',
    summary: 'Independent dedicated CLICK button positioned above the touchpad (or draggable anywhere when detached).',
    content: `package com.omegafloat.cursor.ui.overlay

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
        alpha = (cfg.touchpadOpacityPercent / 100f).coerceIn(0.3f, 1f)
        bgDrawable.setColor(Color.argb(225, 22, 24, 34))
        bgDrawable.setStroke(ScreenBounds.dp(context, 1.5f), cfg.theme.clickAccent)
        label.setTextColor(Color.WHITE)
    }

    private fun setupTouch() {
        setOnTouchListener { _, event ->
            val lp = layoutParams as? WindowManager.LayoutParams ?: return@setOnTouchListener false
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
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
`,
  },
  {
    path: 'app/src/main/java/com/omegafloat/cursor/ui/overlay/TouchpadOverlayView.kt',
    language: 'kotlin',
    group: 'UI & Overlays',
    summary: 'Exact 4-column floating touchpad matching the layout reference: top Settings/<< />>/CLICK, side Center/Scroll/Gesture, bottom Back/Home/Recents, plus drag-to-reposition and handedness mirroring.',
    content: `package com.omegafloat.cursor.ui.overlay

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
        alpha = (cfg.touchpadOpacityPercent / 100f).coerceIn(0.25f, 1.0f)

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
        val btnClick = makeAccentKey("◎", theme.clickAccent) { listener.onTap() }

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
`,
  },
  {
    path: 'app/src/main/java/com/omegafloat/cursor/ui/MainActivity.kt',
    language: 'kotlin',
    group: 'UI & Overlays',
    summary: 'First-run permission onboarding activity with live permission status and direct navigation to Overlay, Accessibility, and Notification settings.',
    content: `package com.omegafloat.cursor.ui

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
                Uri.parse("package:\$packageName")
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

        notifStatus.text = if (hasNotif) "Granted" else "Optional on API < 33"
        notifStatus.setTextColor(Color.parseColor(if (hasNotif) "#60A5FA" else "#9AA3B8"))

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
`,
  },
  {
    path: 'app/src/main/java/com/omegafloat/cursor/ui/SettingsActivity.kt',
    language: 'kotlin',
    group: 'UI & Overlays',
    summary: 'Complete customization UI persisting bubble size, opacity (10–100%), touchpad dimensions, speed, sensitivity, animations, theme, handedness, hide-in-landscape, and keyboard minimize.',
    content: `package com.omegafloat.cursor.ui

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

        // Sliders
        root.addView(makeSlider("Floating button size (dp)", 40, 96, cfg.bubbleSizeDp) { v ->
            prefs.update { it.copy(bubbleSizeDp = v) }
        })
        root.addView(makeSlider("Floating button opacity (%)", 10, 100, cfg.bubbleOpacityPercent) { v ->
            prefs.update { it.copy(bubbleOpacityPercent = v) }
        })
        root.addView(makeSlider("Touchpad size (dp)", 220, 380, cfg.touchpadWidthDp) { v ->
            prefs.update { it.copy(touchpadWidthDp = v, touchpadHeightDp = v) }
        })
        root.addView(makeSlider("Touchpad opacity (%)", 25, 100, cfg.touchpadOpacityPercent) { v ->
            prefs.update { it.copy(touchpadOpacityPercent = v) }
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
`,
  },
];
