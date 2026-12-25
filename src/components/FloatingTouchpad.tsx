import React from 'react';
import {
  ChevronDown,
  ChevronsDown,
  ChevronsLeft,
  ChevronsRight,
  ChevronsUp,
  CircleDot,
  Crosshair,
  Hand,
  Home,
  Layers,
  Move,
  Settings,
  Undo2,
} from 'lucide-react';
import type { OmegaConfig, ThemeTokens } from '../lib/omegaConfig';

interface FloatingTouchpadProps {
  config: OmegaConfig;
  theme: ThemeTokens;
  dragActive: boolean;
  onCursorDelta: (dx: number, dy: number) => void;
  onClickAction: () => void;
  onDoubleClickAction: () => void;
  onLongPressAction: () => void;
  onToggleDragMode: () => void;
  onCenterCursor: () => void;
  onScrollStart: (dir: -1 | 1) => void;
  onScrollStop: () => void;
  onBack: () => void;
  onHome: () => void;
  onRecents: () => void;
  onOpenSettings: () => void;
  onPadDragDelta: (dx: number, dy: number) => void;
}

export const FloatingTouchpad: React.FC<FloatingTouchpadProps> = ({
  config,
  theme,
  dragActive,
  onCursorDelta,
  onClickAction,
  onDoubleClickAction,
  onLongPressAction,
  onToggleDragMode,
  onCenterCursor,
  onScrollStart,
  onScrollStop,
  onBack,
  onHome,
  onRecents,
  onOpenSettings,
  onPadDragDelta,
}) => {
  const isLeft = config.handedness === 'left';
  const padRef = React.useRef<{ x: number; y: number; downX: number; downY: number; moved: boolean; downAt: number; lastTap: number } | null>(null);
  const longPressTimer = React.useRef<number | null>(null);
  const shellDragRef = React.useRef<{ x: number; y: number } | null>(null);
  const [padActive, setPadActive] = React.useState(false);

  const clearLongPress = () => {
    if (longPressTimer.current !== null) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handlePadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setPadActive(true);
    const now = performance.now();
    padRef.current = {
      x: e.clientX,
      y: e.clientY,
      downX: e.clientX,
      downY: e.clientY,
      moved: false,
      downAt: now,
      lastTap: padRef.current?.lastTap ?? 0,
    };
    clearLongPress();
    longPressTimer.current = window.setTimeout(() => {
      if (padRef.current && !padRef.current.moved) {
        onLongPressAction();
      }
    }, 500);
  };

  const handlePadPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = padRef.current;
    if (!state) return;
    const dx = e.clientX - state.x;
    const dy = e.clientY - state.y;
    state.x = e.clientX;
    state.y = e.clientY;
    if (Math.hypot(e.clientX - state.downX, e.clientY - state.downY) > 6) {
      state.moved = true;
      clearLongPress();
    }
    const velocity = Math.hypot(dx, dy);
    const accel = 1 + Math.min(velocity / 24, 1.8) * (config.cursorSpeed * 0.42);
    const factor = config.cursorSpeed * config.cursorSensitivity * accel * 0.85;
    onCursorDelta(dx * factor, dy * factor);
  };

  const handlePadPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    clearLongPress();
    setPadActive(false);
    const state = padRef.current;
    if (!state) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release mismatch
    }
    const elapsed = performance.now() - state.downAt;
    if (!state.moved && elapsed < 360) {
      const now = performance.now();
      if (now - state.lastTap < 270) {
        onDoubleClickAction();
        state.lastTap = 0;
      } else {
        onClickAction();
        state.lastTap = now;
      }
    }
    padRef.current = {
      x: 0,
      y: 0,
      downX: 0,
      downY: 0,
      moved: false,
      downAt: 0,
      lastTap: state.lastTap,
    };
  };

  const handleShellDragDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    shellDragRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleShellDragMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!shellDragRef.current) return;
    const dx = e.clientX - shellDragRef.current.x;
    const dy = e.clientY - shellDragRef.current.y;
    shellDragRef.current = { x: e.clientX, y: e.clientY };
    onPadDragDelta(dx, dy);
  };

  const handleShellDragUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    shellDragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const widthPx = Math.round(244 * config.touchpadScale);

  const settingsBtn = (
    <button
      type="button"
      onClick={onOpenSettings}
      title="Customize Touchpad"
      className="jelly-key flex h-10 items-center justify-center rounded-xl border border-white/10"
      style={{ color: theme.iconTint }}
    >
      <Settings className="h-4 w-4" />
    </button>
  );

  const moveLeftBtn = (
    <button
      type="button"
      onClick={() => onCursorDelta(-22, 0)}
      title="Move cursor left"
      className="jelly-key flex h-10 items-center justify-center rounded-xl border border-white/10"
      style={{ backgroundColor: theme.keyTint, color: theme.iconTint }}
    >
      <ChevronsLeft className="h-4 w-4" />
    </button>
  );

  const moveRightBtn = (
    <button
      type="button"
      onClick={() => onCursorDelta(22, 0)}
      title="Move cursor right"
      className="jelly-key flex h-10 items-center justify-center rounded-xl border border-white/10"
      style={{ backgroundColor: theme.keyTint, color: theme.iconTint }}
    >
      <ChevronsRight className="h-4 w-4" />
    </button>
  );

  const dedicatedClickBtn = (
    <button
      type="button"
      onClick={onClickAction}
      title="Click at cursor position"
      className="flex h-10 items-center justify-center rounded-xl border transition-transform active:scale-95"
      style={{
        backgroundColor: `${theme.clickAccent}2e`,
        borderColor: `${theme.clickAccent}aa`,
        color: '#ffffff',
      }}
    >
      <Crosshair className="h-4 w-4" />
    </button>
  );

  const leftRail = (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={onCenterCursor}
        title="Center pointer"
        className="jelly-key flex flex-1 items-center justify-center rounded-xl border border-white/10"
        style={{ backgroundColor: 'rgba(96, 165, 250, 0.14)', color: theme.accent }}
      >
        <CircleDot className="h-4 w-4" />
      </button>
      <button
        type="button"
        onPointerDown={() => onScrollStart(1)}
        onPointerUp={onScrollStop}
        onPointerLeave={onScrollStop}
        onPointerCancel={onScrollStop}
        title="Hold to scroll down"
        className="jelly-key flex flex-1 items-center justify-center rounded-xl border border-white/10"
        style={{ backgroundColor: 'rgba(96, 165, 250, 0.14)', color: theme.accent }}
      >
        <ChevronDown className="h-4 w-4" />
      </button>
    </div>
  );

  const rightRail = (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onPointerDown={() => onScrollStart(-1)}
        onPointerUp={onScrollStop}
        onPointerLeave={onScrollStop}
        onPointerCancel={onScrollStop}
        title="Hold to scroll up"
        className="jelly-key flex flex-1 items-center justify-center rounded-xl border border-white/10"
        style={{ backgroundColor: theme.keyTint, color: theme.secondary }}
      >
        <ChevronsUp className="h-4 w-4" />
      </button>
      <button
        type="button"
        onPointerDown={() => onScrollStart(1)}
        onPointerUp={onScrollStop}
        onPointerLeave={onScrollStop}
        onPointerCancel={onScrollStop}
        title="Hold to scroll down"
        className="jelly-key flex flex-1 items-center justify-center rounded-xl border border-white/10"
        style={{ backgroundColor: theme.keyTint, color: theme.secondary }}
      >
        <ChevronsDown className="h-4 w-4" />
      </button>
    </div>
  );

  const gestureBtn = (
    <button
      type="button"
      onClick={onToggleDragMode}
      title="Toggle Drag / Gesture hold"
      className="jelly-key flex h-10 items-center justify-center rounded-xl border"
      style={{
        backgroundColor: dragActive ? `${theme.accent}38` : 'rgba(96, 165, 250, 0.14)',
        borderColor: dragActive ? theme.accent : 'rgba(255,255,255,0.1)',
        color: dragActive ? '#ffffff' : theme.accent,
      }}
    >
      <Hand className="h-4 w-4" />
    </button>
  );

  const backBtn = (
    <button
      type="button"
      onClick={onBack}
      title="Android Back"
      className="jelly-key flex h-10 items-center justify-center rounded-xl border border-white/10"
      style={{ color: theme.iconTint }}
    >
      <Undo2 className="h-4 w-4" />
    </button>
  );

  const homeBtn = (
    <button
      type="button"
      onClick={onHome}
      title="Android Home"
      className="jelly-key flex h-10 items-center justify-center rounded-xl border border-white/10"
      style={{ color: theme.iconTint }}
    >
      <Home className="h-4 w-4" />
    </button>
  );

  const recentsBtn = (
    <button
      type="button"
      onClick={onRecents}
      title="Android Recent Apps"
      className="jelly-key flex h-10 items-center justify-center rounded-xl border border-white/10"
      style={{ color: theme.iconTint }}
    >
      <Layers className="h-4 w-4" />
    </button>
  );

  return (
    <div
      className="glass-shell select-none rounded-[22px] border p-2.5 transition-opacity duration-150"
      style={{
        width: `${widthPx}px`,
        opacity: config.touchpadOpacity / 100,
        borderColor: theme.borderGlow,
      }}
    >
      {/* Subtle drag handle grip above touchpad grid */}
      <div className="mb-1.5 flex items-center justify-center">
        <button
          type="button"
          onPointerDown={handleShellDragDown}
          onPointerMove={handleShellDragMove}
          onPointerUp={handleShellDragUp}
          onPointerCancel={handleShellDragUp}
          title="Drag to reposition touchpad"
          className="flex cursor-grab items-center gap-1 rounded-full px-3 py-0.5 text-[10px] text-slate-400 hover:bg-white/10 hover:text-slate-200 active:cursor-grabbing"
        >
          <Move className="h-2.5 w-2.5" />
          <span className="h-0.5 w-6 rounded-full bg-white/30" />
        </button>
      </div>

      {/* Exact 4-column TOP ROW matching reference screenshot */}
      <div className="grid grid-cols-[40px_1fr_1fr_40px] gap-1.5">
        {isLeft ? (
          <>
            {dedicatedClickBtn}
            {moveLeftBtn}
            {moveRightBtn}
            {settingsBtn}
          </>
        ) : (
          <>
            {settingsBtn}
            {moveLeftBtn}
            {moveRightBtn}
            {dedicatedClickBtn}
          </>
        )}
      </div>

      {/* MIDDLE: Side strips + large touch surface */}
      <div className="my-1.5 grid h-[126px] grid-cols-[40px_1fr_40px] gap-1.5">
        {isLeft ? rightRail : leftRail}

        <div
          role="application"
          aria-label="Floating touchpad surface"
          onPointerDown={handlePadPointerDown}
          onPointerMove={handlePadPointerMove}
          onPointerUp={handlePadPointerUp}
          onPointerCancel={handlePadPointerUp}
          className="relative flex cursor-crosshair touch-none items-center justify-center overflow-hidden rounded-2xl border transition-colors"
          style={{
            backgroundColor: theme.padTint,
            borderColor: padActive ? theme.accent : theme.borderGlow,
            boxShadow: 'inset 0 2px 12px rgba(0,0,0,0.45)',
          }}
        >
          {/* Subtle micro grid texture inside trackpad */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.45) 0.75px, transparent 0.75px)',
              backgroundSize: '14px 14px',
            }}
          />
          <span className="pointer-events-none text-[11px] font-medium tracking-wide text-slate-400/80">
            {dragActive ? 'Dragging · Release hand' : 'Slide · Tap to click'}
          </span>
        </div>

        {isLeft ? leftRail : rightRail}
      </div>

      {/* Exact 4-column BOTTOM ROW matching reference screenshot */}
      <div className="grid grid-cols-4 gap-1.5">
        {isLeft ? (
          <>
            {recentsBtn}
            {homeBtn}
            {backBtn}
            {gestureBtn}
          </>
        ) : (
          <>
            {gestureBtn}
            {backBtn}
            {homeBtn}
            {recentsBtn}
          </>
        )}
      </div>
    </div>
  );
};
