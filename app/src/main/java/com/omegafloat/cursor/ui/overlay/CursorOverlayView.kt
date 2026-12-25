package com.omegafloat.cursor.ui.overlay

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
