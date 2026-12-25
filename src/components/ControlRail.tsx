import React from 'react';
import { RotateCcw } from 'lucide-react';
import { THEMES, type ClickMode, type OmegaConfig, type ThemeId } from '../lib/omegaConfig';

interface ControlRailProps {
  config: OmegaConfig;
  landscape: boolean;
  keyboardOpen: boolean;
  onUpdate: (patch: Partial<OmegaConfig>) => void;
  onToggleLandscape: (v: boolean) => void;
  onToggleKeyboard: (v: boolean) => void;
  onReset: () => void;
}

const CLICK_MODES: { id: ClickMode; label: string }[] = [
  { id: 'single', label: 'Single' },
  { id: 'double', label: 'Double' },
  { id: 'long_press', label: 'Long Press' },
  { id: 'drag', label: 'Drag' },
];

export const ControlRail: React.FC<ControlRailProps> = ({
  config,
  landscape,
  keyboardOpen,
  onUpdate,
  onToggleLandscape,
  onToggleKeyboard,
  onReset,
}) => {
  const activeTheme = THEMES[config.theme];

  return (
    <div
      className="flex h-full flex-col gap-5 rounded-2xl border border-white/10 bg-[#10131C]/90 p-5"
      style={{ ['--slider-accent' as string]: activeTheme.accent }}
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-100">
            Touchpad customize
          </h2>
          <p className="text-xs text-slate-400">
            Changes update the floating overlay live and persist locally.
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.08] whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {/* Preview state toggles */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex items-center gap-1 rounded-lg bg-white/[0.04] p-1">
          <button
            type="button"
            onClick={() => onToggleLandscape(false)}
            className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              !landscape ? 'bg-white/12 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Portrait
          </button>
          <button
            type="button"
            onClick={() => onToggleLandscape(true)}
            className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              landscape ? 'bg-white/12 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Landscape
          </button>
        </div>

        <button
          type="button"
          onClick={() => onToggleKeyboard(!keyboardOpen)}
          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            keyboardOpen
              ? 'border-blue-400/50 bg-blue-500/15 text-blue-200'
              : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
          }`}
        >
          {keyboardOpen ? 'Hide Keyboard Mock' : 'Simulate Keyboard'}
        </button>
      </div>

      {/* Exact toggles mirroring the uploaded screenshot */}
      <div className="space-y-3 border-t border-white/10 pt-4">
        <ToggleRow
          label="Hide in landscape"
          desc="Hide touchpad when phone is in landscape mode"
          checked={config.hideInLandscape}
          accent={activeTheme.accent}
          onChange={(v) => onUpdate({ hideInLandscape: v })}
        />
        <ToggleRow
          label="Keyboard"
          desc="Minimize the touchpad when keyboard opens"
          checked={config.minimizeOnKeyboard}
          accent={activeTheme.accent}
          onChange={(v) => onUpdate({ minimizeOnKeyboard: v })}
        />
        <ToggleRow
          label="Detached CLICK button"
          desc="Unlock the upper CLICK button to move it independently"
          checked={config.detachedClick}
          accent={activeTheme.accent}
          onChange={(v) => onUpdate({ detachedClick: v })}
        />
      </div>

      {/* Theme + Handedness */}
      <div className="grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-2">
        <div>
          <span className="mb-2 block text-xs font-medium text-slate-300">Theme</span>
          <div className="flex items-center gap-1 rounded-lg bg-white/[0.04] p-1">
            {(Object.keys(THEMES) as ThemeId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onUpdate({ theme: id })}
                className={`flex-1 rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  config.theme === id ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {id === 'blue' ? 'Blue' : id === 'violet' ? 'Violet' : 'Mono'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-2 block text-xs font-medium text-slate-300">Handedness</span>
          <div className="flex items-center gap-1 rounded-lg bg-white/[0.04] p-1">
            {(['right', 'left'] as const).map((side) => (
              <button
                key={side}
                type="button"
                onClick={() => onUpdate({ handedness: side })}
                className={`flex-1 rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  config.handedness === side
                    ? 'bg-white/15 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {side === 'right' ? 'Right-handed' : 'Left-handed'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Click mode */}
      <div>
        <span className="mb-2 block text-xs font-medium text-slate-300">
          Dedicated CLICK behavior
        </span>
        <div className="flex items-center gap-1 rounded-lg bg-white/[0.04] p-1">
          {CLICK_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onUpdate({ clickMode: m.id })}
              className={`flex-1 rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                config.clickMode === m.id
                  ? 'bg-white/15 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Precision Sliders */}
      <div className="grid gap-3.5 border-t border-white/10 pt-4 sm:grid-cols-2">
        <SliderRow
          label="Power bubble size"
          valueLabel={`${config.bubbleSize}dp`}
          min={40}
          max={80}
          step={2}
          value={config.bubbleSize}
          onChange={(v) => onUpdate({ bubbleSize: v })}
        />
        <SliderRow
          label="Power bubble opacity"
          valueLabel={`${config.bubbleOpacity}%`}
          min={10}
          max={100}
          step={1}
          value={config.bubbleOpacity}
          onChange={(v) => onUpdate({ bubbleOpacity: v })}
        />
        <SliderRow
          label="Touchpad size"
          valueLabel={`${Math.round(config.touchpadScale * 100)}%`}
          min={0.82}
          max={1.12}
          step={0.02}
          value={config.touchpadScale}
          onChange={(v) => onUpdate({ touchpadScale: v })}
        />
        <SliderRow
          label="Touchpad opacity"
          valueLabel={`${config.touchpadOpacity}%`}
          min={25}
          max={100}
          step={1}
          value={config.touchpadOpacity}
          onChange={(v) => onUpdate({ touchpadOpacity: v })}
        />
        <SliderRow
          label="Cursor speed"
          valueLabel={`${config.cursorSpeed.toFixed(1)}×`}
          min={0.5}
          max={2.6}
          step={0.1}
          value={config.cursorSpeed}
          onChange={(v) => onUpdate({ cursorSpeed: v })}
        />
        <SliderRow
          label="Cursor sensitivity"
          valueLabel={`${config.cursorSensitivity.toFixed(1)}×`}
          min={0.5}
          max={2.6}
          step={0.1}
          value={config.cursorSensitivity}
          onChange={(v) => onUpdate({ cursorSensitivity: v })}
        />
        <SliderRow
          label="Animation intensity"
          valueLabel={`${Math.round(config.animationIntensity * 100)}%`}
          min={0}
          max={1.5}
          step={0.05}
          value={config.animationIntensity}
          onChange={(v) => onUpdate({ animationIntensity: v })}
        />
        <SliderRow
          label="Auto-hide timer"
          valueLabel={config.autoHideSeconds === 0 ? 'Off' : `${config.autoHideSeconds}s`}
          min={0}
          max={60}
          step={5}
          value={config.autoHideSeconds}
          onChange={(v) => onUpdate({ autoHideSeconds: v })}
        />
      </div>
    </div>
  );
};

interface ToggleRowProps {
  label: string;
  desc: string;
  checked: boolean;
  accent: string;
  onChange: (next: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ label, desc, checked, accent, onChange }) => (
  <div className="flex items-center justify-between gap-4">
    <div>
      <p className="text-sm font-medium text-slate-100">{label}</p>
      <p className="text-xs text-slate-400">{desc}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="relative h-6 w-11 shrink-0 rounded-full transition-colors"
      style={{ backgroundColor: checked ? accent : 'rgba(255,255,255,0.16)' }}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'left-5.5' : 'left-0.5'
        }`}
      />
    </button>
  </div>
);

interface SliderRowProps {
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (next: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  valueLabel,
  min,
  max,
  step,
  value,
  onChange,
}) => (
  <label className="block">
    <div className="mb-1.5 flex items-center justify-between text-xs">
      <span className="text-slate-300">{label}</span>
      <span className="font-mono text-slate-200 tabular-nums">{valueLabel}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="omega-slider w-full"
    />
  </label>
);
