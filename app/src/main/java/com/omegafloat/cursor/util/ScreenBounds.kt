package com.omegafloat.cursor.util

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
