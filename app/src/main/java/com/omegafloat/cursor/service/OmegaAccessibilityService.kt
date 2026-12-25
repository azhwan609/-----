package com.omegafloat.cursor.service

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.content.Context
import android.graphics.Path
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.text.TextUtils
import android.view.accessibility.AccessibilityEvent
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Genuine Android AccessibilityService powering system-wide clicks,
 * double-taps, long-presses, continuous drag-and-drop (API 26+ continueStroke),
 * directional scrolling, and Back/Home/Recent Apps actions.
 *
 * Requires manual user opt-in in Android Settings -> Accessibility.
 */
class OmegaAccessibilityService : AccessibilityService() {

    private val mainHandler = Handler(Looper.getMainLooper())
    private var activeDragStroke: GestureDescription.StrokeDescription? = null
    private var lastDragX = 0f
    private var lastDragY = 0f

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this
        _isConnected.value = true
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        // Lightweight hook; window content events allow responsive gesture timing
        // without polling or capturing sensitive text.
    }

    override fun onInterrupt() {
        endDrag()
    }

    override fun onDestroy() {
        endDrag()
        if (instance === this) {
            instance = null
        }
        _isConnected.value = false
        super.onDestroy()
    }

    fun performTap(x: Float, y: Float, onComplete: ((Boolean) -> Unit)? = null) {
        val path = Path().apply {
            moveTo(x, y)
            lineTo(x + 0.5f, y + 0.5f)
        }
        val stroke = GestureDescription.StrokeDescription(path, 0L, 48L)
        dispatchSingleStroke(stroke, onComplete)
    }

    fun performDoubleTap(x: Float, y: Float, onComplete: ((Boolean) -> Unit)? = null) {
        val path1 = Path().apply { moveTo(x, y); lineTo(x + 0.5f, y + 0.5f) }
        val stroke1 = GestureDescription.StrokeDescription(path1, 0L, 45L)
        val path2 = Path().apply { moveTo(x, y); lineTo(x + 0.5f, y + 0.5f) }
        val stroke2 = GestureDescription.StrokeDescription(path2, 130L, 45L)

        val gesture = GestureDescription.Builder()
            .addStroke(stroke1)
            .addStroke(stroke2)
            .build()
        dispatchGesture(gesture, object : GestureResultCallback() {
            override fun onCompleted(gestureDescription: GestureDescription?) {
                onComplete?.invoke(true)
            }
            override fun onCancelled(gestureDescription: GestureDescription?) {
                onComplete?.invoke(false)
            }
        }, mainHandler)
    }

    fun performLongPress(
        x: Float,
        y: Float,
        durationMs: Long = 620L,
        onComplete: ((Boolean) -> Unit)? = null
    ) {
        val path = Path().apply {
            moveTo(x, y)
            lineTo(x + 0.5f, y + 0.5f)
        }
        val stroke = GestureDescription.StrokeDescription(path, 0L, durationMs.coerceIn(450L, 2000L))
        dispatchSingleStroke(stroke, onComplete)
    }

    /**
     * Begins a genuine continuous drag stroke at the current cursor position.
     * Call [updateDrag] as the user slides across the touchpad and [endDrag] on release.
     */
    fun beginDrag(x: Float, y: Float) {
        if (activeDragStroke != null) endDrag()
        val path = Path().apply {
            moveTo(x, y)
            lineTo(x + 1f, y + 1f)
        }
        val stroke = GestureDescription.StrokeDescription(path, 0L, 60L, true)
        activeDragStroke = stroke
        lastDragX = x + 1f
        lastDragY = y + 1f
        dispatchGesture(GestureDescription.Builder().addStroke(stroke).build(), null, mainHandler)
    }

    fun updateDrag(x: Float, y: Float) {
        val current = activeDragStroke ?: return
        val path = Path().apply {
            moveTo(lastDragX, lastDragY)
            lineTo(x, y)
        }
        val next = current.continueStroke(path, 0L, 35L, true)
        activeDragStroke = next
        lastDragX = x
        lastDragY = y
        dispatchGesture(GestureDescription.Builder().addStroke(next).build(), null, mainHandler)
    }

    fun endDrag() {
        val current = activeDragStroke ?: return
        activeDragStroke = null
        val path = Path().apply {
            moveTo(lastDragX, lastDragY)
            lineTo(lastDragX, lastDragY)
        }
        val finalStroke = current.continueStroke(path, 0L, 20L, false)
        dispatchGesture(
            GestureDescription.Builder().addStroke(finalStroke).build(),
            null,
            mainHandler
        )
    }

    fun isDragging(): Boolean = activeDragStroke != null

    /**
     * Dispatches a smooth vertical or horizontal swipe centered around (anchorX, anchorY).
     */
    fun performScroll(
        anchorX: Float,
        anchorY: Float,
        deltaX: Float,
        deltaY: Float,
        durationMs: Long = 220L
    ) {
        val maxY = resources.displayMetrics.heightPixels.toFloat() - 120f
        val maxX = resources.displayMetrics.widthPixels.toFloat() - 40f

        val startX = anchorX.coerceIn(40f, maxX)
        val startY = anchorY.coerceIn(120f, maxY)
        val endX = (startX + deltaX).coerceIn(40f, maxX)
        val endY = (startY + deltaY).coerceIn(120f, maxY)

        val path = Path().apply {
            moveTo(startX, startY)
            lineTo(endX, endY)
        }
        val stroke = GestureDescription.StrokeDescription(path, 0L, durationMs.coerceIn(80L, 600L))
        dispatchSingleStroke(stroke, null)
    }

    fun actionBack(): Boolean = performGlobalAction(GLOBAL_ACTION_BACK)
    fun actionHome(): Boolean = performGlobalAction(GLOBAL_ACTION_HOME)
    fun actionRecents(): Boolean = performGlobalAction(GLOBAL_ACTION_RECENTS)

    private fun dispatchSingleStroke(
        stroke: GestureDescription.StrokeDescription,
        onComplete: ((Boolean) -> Unit)?
    ) {
        val gesture = GestureDescription.Builder().addStroke(stroke).build()
        dispatchGesture(gesture, object : GestureResultCallback() {
            override fun onCompleted(gestureDescription: GestureDescription?) {
                onComplete?.invoke(true)
            }
            override fun onCancelled(gestureDescription: GestureDescription?) {
                onComplete?.invoke(false)
            }
        }, mainHandler)
    }

    companion object {
        @Volatile
        var instance: OmegaAccessibilityService? = null
            private set

        private val _isConnected = MutableStateFlow(false)
        val isConnected: StateFlow<Boolean> = _isConnected.asStateFlow()

        fun isEnabledInSettings(context: Context): Boolean {
            val expected = "${context.packageName}/${OmegaAccessibilityService::class.java.canonicalName}"
            val enabled = Settings.Secure.getString(
                context.contentResolver,
                Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
            ) ?: return false

            val splitter = TextUtils.SimpleStringSplitter(':')
            splitter.setString(enabled)
            while (splitter.hasNext()) {
                if (splitter.next().equals(expected, ignoreCase = true)) {
                    return true
                }
            }
            return false
        }
    }
}
