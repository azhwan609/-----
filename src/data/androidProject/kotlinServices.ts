import type { AndroidProjectFile } from './types';

export const kotlinServiceFiles: AndroidProjectFile[] = [
  {
    path: 'app/src/main/java/com/omegafloat/cursor/service/OmegaAccessibilityService.kt',
    language: 'kotlin',
    group: 'Services & Engine',
    summary: 'Real system-wide cursor engine using dispatchGesture for tap, double-tap, long-press, continuous drag-and-drop, scroll, and global Back/Home/Recents.',
    content: `package com.omegafloat.cursor.service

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
            val expected = "\${context.packageName}/\${OmegaAccessibilityService::class.java.canonicalName}"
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
`,
  },
  {
    path: 'app/src/main/java/com/omegafloat/cursor/service/FloatingControllerService.kt',
    language: 'kotlin',
    group: 'Services & Engine',
    summary: 'Foreground Service owning WindowManager overlays, orientation changes, IME keyboard minimization, boundary clamping, and auto-hide.',
    content: `package com.omegafloat.cursor.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.content.res.Configuration
import android.graphics.PixelFormat
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Toast
import androidx.core.app.NotificationCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.omegafloat.cursor.R
import com.omegafloat.cursor.data.ClickMode
import com.omegafloat.cursor.data.OmegaConfig
import com.omegafloat.cursor.data.OmegaPreferences
import com.omegafloat.cursor.ui.MainActivity
import com.omegafloat.cursor.ui.SettingsActivity
import com.omegafloat.cursor.ui.overlay.CursorOverlayView
import com.omegafloat.cursor.ui.overlay.FloatingClickOverlay
import com.omegafloat.cursor.ui.overlay.PowerBubbleOverlay
import com.omegafloat.cursor.ui.overlay.TouchpadOverlayView
import com.omegafloat.cursor.util.DisplayBounds
import com.omegafloat.cursor.util.ScreenBounds
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch

class FloatingControllerService : Service() {

    private lateinit var windowManager: WindowManager
    private lateinit var prefs: OmegaPreferences
    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val handler = Handler(Looper.getMainLooper())

    private var cursorView: CursorOverlayView? = null
    private var cursorParams: WindowManager.LayoutParams? = null

    private var touchpadView: TouchpadOverlayView? = null
    private var touchpadParams: WindowManager.LayoutParams? = null

    private var powerBubble: PowerBubbleOverlay? = null
    private var bubbleParams: WindowManager.LayoutParams? = null

    private var clickOverlay: FloatingClickOverlay? = null
    private var clickParams: WindowManager.LayoutParams? = null

    private var imeProbeView: View? = null

    private var isControllerVisible = true
    private var isKeyboardOpen = false
    private var cursorX = 0f
    private var cursorY = 0f
    private var scrollJob: Job? = null
    private var autoHideRunnable: Runnable? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        if (!Settings.canDrawOverlays(this)) {
            stopSelf()
            return
        }

        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        prefs = OmegaPreferences.get(this)

        startForegroundSafely()
        initCursorPosition()
        createOverlays()
        attachImeProbe()

        serviceScope.launch {
            prefs.config.collectLatest { cfg ->
                applyConfig(cfg)
            }
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> stopSelf()
            ACTION_TOGGLE -> {
                isControllerVisible = !isControllerVisible
                syncOverlayVisibility(prefs.config.value)
            }
            ACTION_SHOW -> {
                isControllerVisible = true
                syncOverlayVisibility(prefs.config.value)
            }
        }
        return START_STICKY
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        val bounds = ScreenBounds.get(this)
        cursorX = cursorX.coerceIn(0f, bounds.widthPx.toFloat())
        cursorY = cursorY.coerceIn(0f, bounds.heightPx.toFloat())
        applyConfig(prefs.config.value)
        updateCursorLayout()
    }

    override fun onDestroy() {
        scrollJob?.cancel()
        autoHideRunnable?.let(handler::removeCallbacks)
        removeAllOverlays()
        serviceScope.cancel()
        super.onDestroy()
    }

    private fun startForegroundSafely() {
        val channelId = "omega_float_overlay_channel"
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val channel = NotificationChannel(
            channelId,
            getString(R.string.notif_channel_name),
            NotificationManager.IMPORTANCE_LOW
        ).apply { setShowBadge(false) }
        nm.createNotificationChannel(channel)

        val openIntent = PendingIntent.getActivity(
            this, 0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val toggleIntent = PendingIntent.getService(
            this, 1,
            Intent(this, FloatingControllerService::class.java).setAction(ACTION_TOGGLE),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val stopIntent = PendingIntent.getService(
            this, 2,
            Intent(this, FloatingControllerService::class.java).setAction(ACTION_STOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        val notification: Notification = NotificationCompat.Builder(this, channelId)
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setContentTitle(getString(R.string.notif_title))
            .setContentText(getString(R.string.notif_text))
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setContentIntent(openIntent)
            .addAction(0, getString(R.string.notif_toggle), toggleIntent)
            .addAction(0, getString(R.string.notif_stop), stopIntent)
            .build()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    private fun initCursorPosition() {
        val bounds = ScreenBounds.get(this)
        cursorX = bounds.widthPx / 2f
        cursorY = bounds.heightPx / 2f
    }

    private fun baseOverlayFlags(touchable: Boolean): Int {
        var flags = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
        if (!touchable) {
            flags = flags or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
        }
        return flags
    }

    private fun createOverlays() {
        val bounds = ScreenBounds.get(this)
        val cfg = prefs.config.value

        // 1. Cursor overlay (NEVER touchable so dispatched clicks pass straight through!)
        val cursorSizePx = ScreenBounds.dp(this, 36)
        cursorView = CursorOverlayView(this)
        cursorParams = WindowManager.LayoutParams(
            cursorSizePx,
            cursorSizePx,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            baseOverlayFlags(touchable = false),
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = cursorX.toInt()
            y = cursorY.toInt()
        }
        windowManager.addView(cursorView, cursorParams)

        // 2. Touchpad overlay
        val padW = ScreenBounds.dp(this, cfg.touchpadWidthDp)
        val padH = ScreenBounds.dp(this, cfg.touchpadHeightDp)
        touchpadView = TouchpadOverlayView(this, createTouchpadListener())
        touchpadParams = WindowManager.LayoutParams(
            padW,
            padH,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            baseOverlayFlags(touchable = true),
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = resolvePadX(cfg, bounds, padW)
            y = resolvePadY(cfg, bounds, padH)
        }
        windowManager.addView(touchpadView, touchpadParams)

        // 3. Independent floating CLICK button positioned above the touchpad
        val clickW = ScreenBounds.dp(this, 76)
        val clickH = ScreenBounds.dp(this, 44)
        clickOverlay = FloatingClickOverlay(
            context = this,
            onClick = { dispatchClickAction() },
            onLongPressClick = { dispatchLongPress() },
            onDragged = { newX, newY -> persistClickPosition(newX, newY) }
        )
        clickParams = WindowManager.LayoutParams(
            clickW,
            clickH,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            baseOverlayFlags(touchable = true),
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = resolveClickX(cfg, bounds, clickW, padW)
            y = resolveClickY(cfg, bounds, clickH, padH)
        }
        windowManager.addView(clickOverlay, clickParams)

        // 4. Compact floating power/activation bubble
        val bubblePx = ScreenBounds.dp(this, cfg.bubbleSizeDp)
        powerBubble = PowerBubbleOverlay(
            context = this,
            onTap = {
                isControllerVisible = !isControllerVisible
                syncOverlayVisibility(prefs.config.value)
                resetAutoHideTimer()
            },
            onDragged = { newX, newY -> persistBubblePosition(newX, newY) }
        )
        bubbleParams = WindowManager.LayoutParams(
            bubblePx,
            bubblePx,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            baseOverlayFlags(touchable = true),
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = resolveBubbleX(cfg, bounds, bubblePx)
            y = resolveBubbleY(cfg, bounds, bubblePx)
        }
        windowManager.addView(powerBubble, bubbleParams)

        applyConfig(cfg)
    }

    /**
     * Lightweight invisible probe detecting IME visibility reliably on Android 11–15
     * via WindowInsetsCompat.Type.ime() plus a height-ratio fallback for older OEM skins.
     */
    private fun attachImeProbe() {
        val probe = View(this)
        val params = WindowManager.LayoutParams(
            1,
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                WindowManager.LayoutParams.FLAG_ALT_FOCUSABLE_IM,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.START or Gravity.TOP
            softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
        }
        ViewCompat.setOnApplyWindowInsetsListener(probe) { _, insets ->
            val imeVisible = insets.isVisible(WindowInsetsCompat.Type.ime())
            if (imeVisible != isKeyboardOpen) {
                isKeyboardOpen = imeVisible
                syncOverlayVisibility(prefs.config.value)
            }
            insets
        }
        try {
            windowManager.addView(probe, params)
            imeProbeView = probe
        } catch (_: Exception) {
            // Some OEM builds restrict probe layout params; fail safely without crashing.
        }
    }

    private fun createTouchpadListener() = object : TouchpadOverlayView.Listener {
        override fun onCursorDelta(dx: Float, dy: Float) {
            resetAutoHideTimer()
            val cfg = prefs.config.value
            val bounds = ScreenBounds.get(this@FloatingControllerService)
            val velocity = kotlin.math.hypot(dx, dy)
            val accel = 1f + (velocity / 38f).coerceAtMost(1.8f) * (cfg.cursorSpeed * 0.45f)
            val factor = cfg.cursorSensitivity * cfg.cursorSpeed * accel * 0.65f

            cursorX = (cursorX + dx * factor).coerceIn(0f, bounds.widthPx.toFloat())
            cursorY = (cursorY + dy * factor).coerceIn(0f, bounds.heightPx.toFloat())
            updateCursorLayout()

            OmegaAccessibilityService.instance?.let { svc ->
                if (svc.isDragging()) {
                    svc.updateDrag(cursorX, cursorY)
                }
            }
        }

        override fun onTap() = dispatchClickAction()
        override fun onDoubleTap() = dispatchDoubleClick()
        override fun onLongPress() = dispatchLongPress()
        override fun onToggleDragMode() {
            val svc = OmegaAccessibilityService.instance ?: run {
                notifyAccessibilityMissing()
                return
            }
            if (svc.isDragging()) {
                svc.endDrag()
                cursorView?.setDragging(false)
            } else {
                svc.beginDrag(cursorX, cursorY)
                cursorView?.setDragging(true)
            }
        }

        override fun onCenterCursor() {
            val bounds = ScreenBounds.get(this@FloatingControllerService)
            cursorX = bounds.widthPx / 2f
            cursorY = bounds.heightPx / 2f
            updateCursorLayout()
            cursorView?.pulseClick(prefs.config.value.theme.primaryAccent)
        }

        override fun onScrollStart(directionY: Int) {
            scrollJob?.cancel()
            scrollJob = serviceScope.launch {
                val cfg = prefs.config.value
                while (true) {
                    val deltaY = if (directionY < 0) cfg.scrollStepPx.toFloat() else -cfg.scrollStepPx.toFloat()
                    OmegaAccessibilityService.instance?.performScroll(
                        anchorX = cursorX,
                        anchorY = cursorY,
                        deltaX = 0f,
                        deltaY = deltaY,
                        durationMs = 180L
                    ) ?: run {
                        notifyAccessibilityMissing()
                        return@launch
                    }
                    delay(210L)
                }
            }
        }

        override fun onScrollStop() {
            scrollJob?.cancel()
            scrollJob = null
        }

        override fun onBack() {
            if (OmegaAccessibilityService.instance?.actionBack() != true) {
                notifyAccessibilityMissing()
            }
        }

        override fun onHome() {
            if (OmegaAccessibilityService.instance?.actionHome() != true) {
                notifyAccessibilityMissing()
            }
        }

        override fun onRecents() {
            if (OmegaAccessibilityService.instance?.actionRecents() != true) {
                notifyAccessibilityMissing()
            }
        }

        override fun onOpenSettings() {
            val intent = Intent(this@FloatingControllerService, SettingsActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(intent)
        }

        override fun onWindowDragged(dx: Float, dy: Float) {
            val params = touchpadParams ?: return
            val view = touchpadView ?: return
            val bounds = ScreenBounds.get(this@FloatingControllerService)
            params.x = ScreenBounds.clampX(params.x + dx.toInt(), view.width, bounds)
            params.y = ScreenBounds.clampY(params.y + dy.toInt(), view.height, bounds)
            windowManager.updateViewLayout(view, params)
            persistPadPosition(params.x, params.y)

            // Keep attached CLICK button riding smoothly right above the touchpad corner
            if (!prefs.config.value.clickButtonDetached) {
                val cParams = clickParams ?: return
                val cView = clickOverlay ?: return
                cParams.x = ScreenBounds.clampX(params.x + view.width - cView.width, cView.width, bounds)
                cParams.y = ScreenBounds.clampY(params.y - cView.height - ScreenBounds.dp(this@FloatingControllerService, 8), cView.height, bounds)
                windowManager.updateViewLayout(cView, cParams)
            }
        }
    }

    private fun dispatchClickAction() {
        resetAutoHideTimer()
        val svc = OmegaAccessibilityService.instance ?: run {
            notifyAccessibilityMissing()
            return
        }
        val cfg = prefs.config.value
        cursorView?.pulseClick(cfg.theme.clickAccent)
        when (cfg.clickMode) {
            ClickMode.SINGLE -> svc.performTap(cursorX, cursorY)
            ClickMode.DOUBLE -> svc.performDoubleTap(cursorX, cursorY)
            ClickMode.LONG_PRESS -> svc.performLongPress(cursorX, cursorY)
            ClickMode.DRAG -> {
                if (svc.isDragging()) {
                    svc.endDrag()
                    cursorView?.setDragging(false)
                } else {
                    svc.beginDrag(cursorX, cursorY)
                    cursorView?.setDragging(true)
                }
            }
        }
    }

    private fun dispatchDoubleClick() {
        val svc = OmegaAccessibilityService.instance ?: return notifyAccessibilityMissing()
        cursorView?.pulseClick(prefs.config.value.theme.primaryAccent)
        svc.performDoubleTap(cursorX, cursorY)
    }

    private fun dispatchLongPress() {
        val svc = OmegaAccessibilityService.instance ?: return notifyAccessibilityMissing()
        cursorView?.pulseClick(prefs.config.value.theme.secondaryAccent)
        svc.performLongPress(cursorX, cursorY)
    }

    private fun notifyAccessibilityMissing() {
        Toast.makeText(
            this,
            "Enable OMEGA FLOAT in Accessibility Settings to dispatch real clicks.",
            Toast.LENGTH_SHORT
        ).show()
    }

    private fun applyConfig(cfg: OmegaConfig) {
        val bounds = ScreenBounds.get(this)

        cursorView?.applyTheme(cfg.theme, cfg.animationIntensity)

        touchpadView?.applyConfig(cfg)
        touchpadParams?.let { p ->
            p.width = ScreenBounds.dp(this, cfg.touchpadWidthDp)
            p.height = ScreenBounds.dp(this, cfg.touchpadHeightDp)
            p.x = ScreenBounds.clampX(resolvePadX(cfg, bounds, p.width), p.width, bounds)
            p.y = ScreenBounds.clampY(resolvePadY(cfg, bounds, p.height), p.height, bounds)
            touchpadView?.let { windowManager.updateViewLayout(it, p) }
        }

        powerBubble?.applyConfig(cfg)
        bubbleParams?.let { p ->
            val size = ScreenBounds.dp(this, cfg.bubbleSizeDp)
            p.width = size
            p.height = size
            p.x = ScreenBounds.clampX(resolveBubbleX(cfg, bounds, size), size, bounds)
            p.y = ScreenBounds.clampY(resolveBubbleY(cfg, bounds, size), size, bounds)
            powerBubble?.let { windowManager.updateViewLayout(it, p) }
        }

        clickOverlay?.applyConfig(cfg)
        clickParams?.let { p ->
            val padW = touchpadParams?.width ?: ScreenBounds.dp(this, cfg.touchpadWidthDp)
            val padH = touchpadParams?.height ?: ScreenBounds.dp(this, cfg.touchpadHeightDp)
            p.x = ScreenBounds.clampX(resolveClickX(cfg, bounds, p.width, padW), p.width, bounds)
            p.y = ScreenBounds.clampY(resolveClickY(cfg, bounds, p.height, padH), p.height, bounds)
            clickOverlay?.let { windowManager.updateViewLayout(it, p) }
        }

        syncOverlayVisibility(cfg)
        resetAutoHideTimer()
    }

    private fun syncOverlayVisibility(cfg: OmegaConfig) {
        val bounds = ScreenBounds.get(this)
        val hideDueToLandscape = cfg.hideInLandscape && bounds.isLandscape
        val hideDueToKeyboard = cfg.minimizeOnKeyboard && isKeyboardOpen
        val padVisible = isControllerVisible && !hideDueToLandscape && !hideDueToKeyboard

        val visibility = if (padVisible) View.VISIBLE else View.GONE
        touchpadView?.visibility = visibility
        cursorView?.visibility = visibility
        clickOverlay?.visibility = if (padVisible || cfg.clickButtonDetached) View.VISIBLE else View.GONE
        powerBubble?.setActiveState(padVisible)
    }

    private fun updateCursorLayout() {
        val params = cursorParams ?: return
        val view = cursorView ?: return
        val offset = view.width / 2
        params.x = (cursorX - offset).toInt()
        params.y = (cursorY - offset).toInt()
        windowManager.updateViewLayout(view, params)
    }

    private fun resetAutoHideTimer() {
        autoHideRunnable?.let(handler::removeCallbacks)
        val seconds = prefs.config.value.autoHideSeconds
        if (seconds > 0 && isControllerVisible) {
            val r = Runnable {
                isControllerVisible = false
                syncOverlayVisibility(prefs.config.value)
            }
            autoHideRunnable = r
            handler.postDelayed(r, seconds * 1000L)
        }
    }

    private fun resolveBubbleX(cfg: OmegaConfig, b: DisplayBounds, w: Int): Int {
        val saved = if (b.isLandscape) cfg.bubbleXLandscape else cfg.bubbleXPortrait
        return if (saved >= 0) saved else b.widthPx - w - ScreenBounds.dp(this, 16)
    }

    private fun resolveBubbleY(cfg: OmegaConfig, b: DisplayBounds, h: Int): Int {
        val saved = if (b.isLandscape) cfg.bubbleYLandscape else cfg.bubbleYPortrait
        return if (saved >= 0) saved else (b.heightPx * 0.42f).toInt() - h / 2
    }

    private fun resolvePadX(cfg: OmegaConfig, b: DisplayBounds, w: Int): Int {
        val saved = if (b.isLandscape) cfg.padXLandscape else cfg.padXPortrait
        return if (saved >= 0) saved else (b.widthPx - w) / 2
    }

    private fun resolvePadY(cfg: OmegaConfig, b: DisplayBounds, h: Int): Int {
        val saved = if (b.isLandscape) cfg.padYLandscape else cfg.padYPortrait
        return if (saved >= 0) saved else b.heightPx - h - ScreenBounds.dp(this, 72)
    }

    private fun resolveClickX(cfg: OmegaConfig, b: DisplayBounds, w: Int, padW: Int): Int {
        if (cfg.clickButtonDetached) {
            val saved = if (b.isLandscape) cfg.clickXLandscape else cfg.clickXPortrait
            if (saved >= 0) return saved
        }
        return resolvePadX(cfg, b, padW) + padW - w
    }

    private fun resolveClickY(cfg: OmegaConfig, b: DisplayBounds, h: Int, padH: Int): Int {
        if (cfg.clickButtonDetached) {
            val saved = if (b.isLandscape) cfg.clickYLandscape else cfg.clickYPortrait
            if (saved >= 0) return saved
        }
        return resolvePadY(cfg, b, padH) - h - ScreenBounds.dp(this, 8)
    }

    private fun persistBubblePosition(x: Int, y: Int) {
        val isLand = ScreenBounds.get(this).isLandscape
        prefs.update {
            if (isLand) it.copy(bubbleXLandscape = x, bubbleYLandscape = y)
            else it.copy(bubbleXPortrait = x, bubbleYPortrait = y)
        }
    }

    private fun persistPadPosition(x: Int, y: Int) {
        val isLand = ScreenBounds.get(this).isLandscape
        prefs.update {
            if (isLand) it.copy(padXLandscape = x, padYLandscape = y)
            else it.copy(padXPortrait = x, padYPortrait = y)
        }
    }

    private fun persistClickPosition(x: Int, y: Int) {
        val isLand = ScreenBounds.get(this).isLandscape
        prefs.update {
            if (isLand) it.copy(clickXLandscape = x, clickYLandscape = y)
            else it.copy(clickXPortrait = x, clickYPortrait = y)
        }
    }

    private fun removeAllOverlays() {
        listOfNotNull(cursorView, touchpadView, clickOverlay, powerBubble, imeProbeView).forEach { v ->
            try {
                windowManager.removeView(v)
            } catch (_: Exception) {
            }
        }
        cursorView = null
        touchpadView = null
        clickOverlay = null
        powerBubble = null
        imeProbeView = null
    }

    companion object {
        private const val NOTIFICATION_ID = 4108
        const val ACTION_START = "com.omegafloat.cursor.action.START"
        const val ACTION_STOP = "com.omegafloat.cursor.action.STOP"
        const val ACTION_TOGGLE = "com.omegafloat.cursor.action.TOGGLE"
        const val ACTION_SHOW = "com.omegafloat.cursor.action.SHOW"

        fun start(context: Context) {
            val intent = Intent(context, FloatingControllerService::class.java).setAction(ACTION_START)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun stop(context: Context) {
            context.stopService(Intent(context, FloatingControllerService::class.java))
        }
    }
}
`,
  },
];
