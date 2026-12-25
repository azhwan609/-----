import React from 'react';
import {
  Bookmark,
  Globe,
  MessageSquare,
  Power,
  Settings2,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { FloatingTouchpad } from './FloatingTouchpad';
import type { OmegaConfig, ThemeTokens } from '../lib/omegaConfig';

interface PhoneSimulatorProps {
  config: OmegaConfig;
  theme: ThemeTokens;
  landscape: boolean;
  keyboardOpen: boolean;
  onOpenCustomize: () => void;
}

type MockScreen = 'home' | 'browser' | 'recents';

const FEED_ITEMS = [
  { id: 1, title: 'System-wide cursor ready', meta: 'AccessibilityService · dispatchGesture', icon: Globe },
  { id: 2, title: 'Browser navigation test', meta: 'Scroll up/down rails act on real feeds', icon: Bookmark },
  { id: 3, title: 'Message thread preview', meta: 'Tap any row using the floating CLICK key', icon: MessageSquare },
  { id: 4, title: 'Orientation boundary lock', meta: 'Overlays clamp inside visible bounds', icon: Smartphone },
  { id: 5, title: 'One-hand reach tuning', meta: 'Switch Left / Right handed layout live', icon: Settings2 },
  { id: 6, title: 'Long-press bubble drag', meta: 'Hold & move power button anywhere', icon: Sparkles },
];

export const PhoneSimulator: React.FC<PhoneSimulatorProps> = ({
  config,
  theme,
  landscape,
  keyboardOpen,
  onOpenCustomize,
}) => {
  const frameRef = React.useRef<HTMLDivElement>(null);
  const feedRef = React.useRef<HTMLDivElement>(null);
  const scrollIntervalRef = React.useRef<number | null>(null);

  const frameW = landscape ? 640 : 346;
  const frameH = landscape ? 356 : 676;

  const [controllerVisible, setControllerVisible] = React.useState(true);
  const [screen, setScreen] = React.useState<MockScreen>('browser');
  const [selectedItem, setSelectedItem] = React.useState<number | null>(1);
  const [lastAction, setLastAction] = React.useState<string>('Ready');
  const [clickCount, setClickCount] = React.useState(0);
  const [dragActive, setDragActive] = React.useState(false);

  const [cursor, setCursor] = React.useState({ x: 170, y: 200 });
  const [rippleKey, setRippleKey] = React.useState(0);

  const [padPos, setPadPos] = React.useState({ x: 51, y: 368 });
  const [bubblePos, setBubblePos] = React.useState({ x: 280, y: 230 });
  const [clickPos, setClickPos] = React.useState({ x: 224, y: 320 });

  const bubbleDragRef = React.useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const clickDragRef = React.useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const padW = Math.round(244 * config.touchpadScale);
  const padH = 266;

  // Re-clamp floating windows inside visible phone bounds on orientation / scale changes
  React.useEffect(() => {
    setCursor((c) => ({
      x: Math.max(8, Math.min(frameW - 12, c.x)),
      y: Math.max(32, Math.min(frameH - 20, c.y)),
    }));
    setPadPos((p) => ({
      x: Math.max(8, Math.min(frameW - padW - 8, p.x)),
      y: Math.max(38, Math.min(frameH - padH - 12, p.y)),
    }));
    setBubblePos((b) => ({
      x: Math.max(8, Math.min(frameW - config.bubbleSize - 8, b.x)),
      y: Math.max(34, Math.min(frameH - config.bubbleSize - 12, b.y)),
    }));
    setClickPos((cp) => ({
      x: Math.max(8, Math.min(frameW - 82, cp.x)),
      y: Math.max(34, Math.min(frameH - 44, cp.y)),
    }));
  }, [frameW, frameH, padW, config.bubbleSize]);

  // Move attached CLICK button cleanly right above the touchpad when docked
  const resolvedClickPos = config.detachedClick
    ? clickPos
    : {
        x: Math.max(8, Math.min(frameW - 82, padPos.x + padW - 76)),
        y: Math.max(34, padPos.y - 42),
      };

  const hiddenByLandscape = config.hideInLandscape && landscape;
  const hiddenByKeyboard = config.minimizeOnKeyboard && keyboardOpen;
  const isPadShown = controllerVisible && !hiddenByLandscape && !hiddenByKeyboard;

  // Trigger real DOM element hit-test inside the phone viewport at cursor coordinates
  const triggerSyntheticClick = (modeLabel: string) => {
    if (config.animationIntensity > 0.05) {
      setRippleKey((k) => k + 1);
    }
    const frame = frameRef.current;
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    const clientX = rect.left + cursor.x;
    const clientY = rect.top + cursor.y;
    const target = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
    if (target && frame.contains(target) && target.dataset.simInteractive === 'true') {
      target.click();
    }
    setClickCount((c) => c + 1);
    setLastAction(`${modeLabel} (${Math.round(cursor.x)}, ${Math.round(cursor.y)})`);
  };

  const handleCursorDelta = (dx: number, dy: number) => {
    setCursor((c) => ({
      x: Math.max(6, Math.min(frameW - 10, c.x + dx)),
      y: Math.max(28, Math.min(frameH - 12, c.y + dy)),
    }));
  };

  const stopScroll = React.useCallback(() => {
    if (scrollIntervalRef.current !== null) {
      window.clearInterval(scrollIntervalRef.current);
      scrollIntervalRef.current = null;
    }
  }, []);

  const startScroll = (dir: -1 | 1) => {
    stopScroll();
    const step = () => {
      feedRef.current?.scrollBy({ top: dir * 56, behavior: 'smooth' });
    };
    step();
    scrollIntervalRef.current = window.setInterval(step, 170);
    setLastAction(dir < 0 ? 'Scroll Up' : 'Scroll Down');
  };

  React.useEffect(() => stopScroll, [stopScroll]);

  // Bubble pointer handling (tap = toggle, drag = reposition)
  const onBubbleDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    bubbleDragRef.current = { x: e.clientX, y: e.clientY, moved: false };
  };
  const onBubbleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = bubbleDragRef.current;
    if (!st) return;
    const dx = e.clientX - st.x;
    const dy = e.clientY - st.y;
    if (Math.hypot(dx, dy) > 4) st.moved = true;
    if (st.moved) {
      st.x = e.clientX;
      st.y = e.clientY;
      setBubblePos((b) => ({
        x: Math.max(6, Math.min(frameW - config.bubbleSize - 6, b.x + dx)),
        y: Math.max(30, Math.min(frameH - config.bubbleSize - 8, b.y + dy)),
      }));
    }
  };
  const onBubbleUp = () => {
    const st = bubbleDragRef.current;
    bubbleDragRef.current = null;
    if (st && !st.moved) {
      setControllerVisible((v) => !v);
      setLastAction(controllerVisible ? 'Touchpad hidden' : 'Touchpad shown');
    }
  };

  // Detached CLICK pointer handling
  const onClickBtnDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    clickDragRef.current = { x: e.clientX, y: e.clientY, moved: false };
  };
  const onClickBtnMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!config.detachedClick) return;
    const st = clickDragRef.current;
    if (!st) return;
    const dx = e.clientX - st.x;
    const dy = e.clientY - st.y;
    if (Math.hypot(dx, dy) > 5) st.moved = true;
    if (st.moved) {
      st.x = e.clientX;
      st.y = e.clientY;
      setClickPos((cp) => ({
        x: Math.max(6, Math.min(frameW - 80, cp.x + dx)),
        y: Math.max(30, Math.min(frameH - 42, cp.y + dy)),
      }));
    }
  };
  const onClickBtnUp = () => {
    const st = clickDragRef.current;
    clickDragRef.current = null;
    if (st && !st.moved) {
      const label =
        config.clickMode === 'double'
          ? 'Double-click'
          : config.clickMode === 'long_press'
          ? 'Long-press'
          : config.clickMode === 'drag'
          ? 'Drag toggle'
          : 'Click';
      if (config.clickMode === 'drag') setDragActive((d) => !d);
      triggerSyntheticClick(label);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Device shell */}
      <div
        className="rounded-[34px] border border-white/15 bg-[#050609] p-2.5 shadow-[0_28px_70px_rgba(0,0,0,0.72)] transition-[width,height] duration-200"
      >
        <div
          ref={frameRef}
          className="relative overflow-hidden rounded-[26px] border border-white/10 bg-[#0D1017]"
          style={{ width: `${frameW}px`, height: `${frameH}px` }}
        >
          {/* Ambient dark mesh background inside simulated Android screen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 20% 15%, ${theme.accent}20 0%, transparent 45%), radial-gradient(circle at 85% 80%, ${theme.secondary}1d 0%, transparent 50%), linear-gradient(180deg, #0E121B 0%, #080A10 100%)`,
            }}
          />

          {/* Android status bar */}
          <div className="relative z-10 flex h-7 items-center justify-between px-4 text-[11px] font-medium text-slate-300 tabular-nums">
            <span>09:41</span>
            <span className="h-2.5 w-16 rounded-full bg-black/70" />
            <span>5G · 92%</span>
          </div>

          {/* Interactive simulated Android app content */}
          <div className="relative z-10 h-[calc(100%-28px)] overflow-hidden px-3.5 pb-4 pt-2">
            {screen === 'browser' && (
              <div className="flex h-full flex-col">
                <div className="mb-2.5 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-300">
                  <span className="truncate">Pointer interaction canvas</span>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {clickCount} taps
                  </span>
                </div>

                <div
                  ref={feedRef}
                  className="omega-scroll flex-1 space-y-2 overflow-y-auto pr-1"
                >
                  {FEED_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = selectedItem === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-sim-interactive="true"
                        onClick={() => {
                          setSelectedItem(item.id);
                          setLastAction(`Opened: ${item.title}`);
                        }}
                        className="flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors"
                        style={{
                          backgroundColor: active
                            ? `${theme.accent}20`
                            : 'rgba(255,255,255,0.03)',
                          borderColor: active
                            ? `${theme.accent}66`
                            : 'rgba(255,255,255,0.07)',
                        }}
                      >
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05]"
                          style={{ color: active ? theme.accent : '#cbd5e1' }}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-semibold text-slate-100">
                            {item.title}
                          </span>
                          <span className="block truncate text-[11px] text-slate-400">
                            {item.meta}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {screen === 'home' && (
              <div className="grid grid-cols-3 gap-3 pt-6">
                {['Browser', 'Messages', 'Games', 'Settings', 'Files', 'Notes'].map((app) => (
                  <button
                    key={app}
                    type="button"
                    data-sim-interactive="true"
                    onClick={() => {
                      setScreen('browser');
                      setLastAction(`Launched ${app}`);
                    }}
                    className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.04] py-4 text-xs font-medium text-slate-200 hover:bg-white/[0.08]"
                  >
                    <Smartphone className="h-5 w-5" style={{ color: theme.accent }} />
                    <span>{app}</span>
                  </button>
                ))}
              </div>
            )}

            {screen === 'recents' && (
              <div className="flex h-full flex-col gap-2 pt-3">
                <p className="text-xs font-medium text-slate-400">Recent Applications</p>
                {['Browser — Article feed', 'Messages — Active thread', 'OMEGA FLOAT — Customize'].map(
                  (label) => (
                    <button
                      key={label}
                      type="button"
                      data-sim-interactive="true"
                      onClick={() => {
                        setScreen('browser');
                        setLastAction(`Switched to ${label}`);
                      }}
                      className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-4 text-left text-xs font-medium text-slate-100"
                    >
                      {label}
                    </button>
                  )
                )}
              </div>
            )}
          </div>

          {/* Soft keyboard mock when Keyboard Open simulation is enabled */}
          {keyboardOpen && (
            <div className="absolute bottom-0 left-0 right-0 z-20 border-t border-white/15 bg-[#121620] px-2 pb-3 pt-2">
              <div className="mb-1.5 flex items-center justify-between px-1 text-[10px] text-slate-400">
                <span>On-screen keyboard active</span>
                <span>{config.minimizeOnKeyboard ? 'Touchpad minimized' : 'Touchpad visible'}</span>
              </div>
              <div className="grid grid-cols-10 gap-1">
                {'QWERTYUIOP'.split('').map((k) => (
                  <span
                    key={k}
                    className="flex h-8 items-center justify-center rounded-md bg-white/10 text-[11px] font-medium text-slate-200"
                  >
                    {k}
                  </span>
                ))}
              </div>
              <div className="mt-1 grid grid-cols-9 gap-1 px-2">
                {'ASDFGHJKL'.split('').map((k) => (
                  <span
                    key={k}
                    className="flex h-8 items-center justify-center rounded-md bg-white/10 text-[11px] font-medium text-slate-200"
                  >
                    {k}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Hidden-by-rule quiet hint inside phone frame */}
          {!isPadShown && (hiddenByLandscape || hiddenByKeyboard) && (
            <div className="pointer-events-none absolute left-1/2 top-11 z-30 -translate-x-1/2 rounded-lg border border-white/10 bg-[#0d1018]/90 px-3 py-1 text-[11px] text-slate-300">
              {hiddenByLandscape
                ? 'Hidden in landscape (preference enabled)'
                : 'Minimized while keyboard is open'}
            </div>
          )}

          {/* Independent floating CLICK button positioned above touchpad (or detached) */}
          {(isPadShown || config.detachedClick) && (
            <button
              type="button"
              onPointerDown={onClickBtnDown}
              onPointerMove={onClickBtnMove}
              onPointerUp={onClickBtnUp}
              style={{
                left: `${resolvedClickPos.x}px`,
                top: `${resolvedClickPos.y}px`,
                opacity: config.touchpadOpacity / 100,
                borderColor: `${theme.clickAccent}cc`,
              }}
              className="glass-shell absolute z-40 flex h-9 w-[74px] items-center justify-center rounded-xl border text-[11px] font-semibold tracking-wider text-white active:scale-95"
              title={
                config.detachedClick
                  ? 'Independent CLICK button (tap to click, drag to move)'
                  : 'CLICK button docked above touchpad'
              }
            >
              CLICK
            </button>
          )}

          {/* Floating Touchpad Controller */}
          {isPadShown && (
            <div
              className="absolute z-30"
              style={{ left: `${padPos.x}px`, top: `${padPos.y}px` }}
            >
              <FloatingTouchpad
                config={config}
                theme={theme}
                dragActive={dragActive}
                onCursorDelta={handleCursorDelta}
                onClickAction={() => triggerSyntheticClick('Tap')}
                onDoubleClickAction={() => triggerSyntheticClick('Double-tap')}
                onLongPressAction={() => triggerSyntheticClick('Long-press')}
                onToggleDragMode={() => {
                  setDragActive((d) => {
                    const next = !d;
                    setLastAction(next ? 'Drag hold enabled' : 'Drag released');
                    return next;
                  });
                }}
                onCenterCursor={() => {
                  setCursor({ x: frameW / 2, y: Math.max(80, (frameH - 120) / 2) });
                  setRippleKey((k) => k + 1);
                  setLastAction('Pointer centered');
                }}
                onScrollStart={startScroll}
                onScrollStop={stopScroll}
                onBack={() => {
                  setScreen('browser');
                  setLastAction('GLOBAL_ACTION_BACK');
                }}
                onHome={() => {
                  setScreen('home');
                  setLastAction('GLOBAL_ACTION_HOME');
                }}
                onRecents={() => {
                  setScreen('recents');
                  setLastAction('GLOBAL_ACTION_RECENTS');
                }}
                onOpenSettings={onOpenCustomize}
                onPadDragDelta={(dx, dy) => {
                  setPadPos((p) => ({
                    x: Math.max(6, Math.min(frameW - padW - 6, p.x + dx)),
                    y: Math.max(36, Math.min(frameH - padH - 8, p.y + dy)),
                  }));
                }}
              />
            </div>
          )}

          {/* Independent movable Floating Power Bubble */}
          <button
            type="button"
            onPointerDown={onBubbleDown}
            onPointerMove={onBubbleMove}
            onPointerUp={onBubbleUp}
            aria-label="Toggle floating touchpad"
            title="Tap to show/hide touchpad · Drag to reposition"
            className="glass-shell absolute z-50 flex items-center justify-center rounded-full border transition-transform active:scale-95"
            style={{
              width: `${config.bubbleSize}px`,
              height: `${config.bubbleSize}px`,
              left: `${bubblePos.x}px`,
              top: `${bubblePos.y}px`,
              opacity: config.bubbleOpacity / 100,
              borderColor: isPadShown ? theme.accent : 'rgba(255,255,255,0.28)',
              color: isPadShown ? theme.accent : '#e2e8f0',
            }}
          >
            <Power className="h-5 w-5" />
          </button>

          {/* Non-touchable floating pointer cursor arrow (never intercepts dispatched clicks!) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-50"
            style={{
              left: `${cursor.x}px`,
              top: `${cursor.y}px`,
              transition: `transform ${Math.max(40, 120 - config.animationIntensity * 45)}ms ease-out`,
            }}
          >
            {rippleKey > 0 && config.animationIntensity > 0.05 && (
              <span
                key={rippleKey}
                className="absolute -left-4 -top-4 h-8 w-8 animate-ping rounded-full border-2 opacity-60"
                style={{ borderColor: theme.clickAccent, animationIterationCount: 1 }}
              />
            )}
            <svg width="24" height="28" viewBox="0 0 24 28" fill="none">
              <path
                d="M2 2L2 22L7.5 17L12 25L15 23.3L10.6 15.6L18 15.2L2 2Z"
                fill="#FFFFFF"
                stroke={dragActive ? theme.secondary : theme.accent}
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Quiet caption line beneath device */}
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
        <span>{lastAction}</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tabular-nums">
          x:{Math.round(cursor.x)} y:{Math.round(cursor.y)}
        </span>
        <span aria-hidden="true">·</span>
        <span>{landscape ? 'Landscape' : 'Portrait'}</span>
      </div>
    </div>
  );
};
