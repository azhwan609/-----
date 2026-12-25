import React from 'react';
import { Bell, Eye, ShieldCheck, Smartphone } from 'lucide-react';

interface PermissionsViewProps {
  accent: string;
}

const STEPS = [
  {
    index: '01.',
    title: 'Display over other apps',
    permission: 'SYSTEM_ALERT_WINDOW',
    intent: 'Settings.ACTION_MANAGE_OVERLAY_PERMISSION',
    icon: Smartphone,
    why: 'Permits the floating touchpad, non-touchable cursor arrow, movable power bubble, and dedicated CLICK button to render above browsers, messaging apps, games, and Android Settings.',
    manualNote:
      'MainActivity opens the exact per-app overlay authorization screen for com.omegafloat.cursor. No silent bypass is attempted.',
  },
  {
    index: '02.',
    title: 'Accessibility Service',
    permission: 'BIND_ACCESSIBILITY_SERVICE',
    intent: 'Settings.ACTION_ACCESSIBILITY_SETTINGS',
    icon: Eye,
    why: 'Powers genuine cursor interaction via AccessibilityService.dispatchGesture (single tap, double-tap, long-press, continuous drag-and-drop, directional scrolling) and performGlobalAction for Back, Home, and Recent Apps.',
    manualNote:
      'On Android 13+ with sideloaded APKs, open Settings -> Apps -> OMEGA FLOAT -> Menu (⋮) -> Allow restricted settings before toggling OMEGA FLOAT Pointer Engine on.',
  },
  {
    index: '03.',
    title: 'Notifications (Android 13+)',
    permission: 'POST_NOTIFICATIONS',
    intent: 'ActivityResultContracts.RequestPermission',
    icon: Bell,
    why: 'Displays the persistent low-priority Foreground Service notification with quick Toggle and Stop actions so Android keeps the floating controller running reliably when switching apps.',
    manualNote:
      'On Android 8.0–12 (API 26–32), notification permission is automatically available without a runtime prompt.',
  },
  {
    index: '04.',
    title: 'Foreground Service Declaration',
    permission: 'FOREGROUND_SERVICE_SPECIAL_USE',
    intent: 'ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE',
    icon: ShieldCheck,
    why: 'Required on Android 14+ (API 34–35) for persistent accessibility overlay controllers, declared in AndroidManifest.xml with PROPERTY_SPECIAL_USE_FGS_SUBTYPE.',
    manualNote:
      'No root access, no hidden APIs, and no external network permissions are declared or requested.',
  },
];

export const PermissionsView: React.FC<PermissionsViewProps> = ({ accent }) => {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="space-y-1.5">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-100">
          First-run Android permission flow
        </h2>
        <p className="max-w-2xl text-sm text-slate-400">
          Implemented directly in MainActivity.kt. Every restricted permission requires explicit
          user approval through the official Android Settings screen.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.permission}
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#10131C]/90 p-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-100">
                      {step.index} {step.title}
                    </h3>
                    <p className="mt-1 font-mono text-[11px] text-slate-400">
                      {step.permission}
                    </p>
                  </div>
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]"
                    style={{ color: accent }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-slate-300">{step.why}</p>
                <p className="text-xs leading-relaxed text-slate-400">{step.manualNote}</p>
              </div>

              <div className="mt-4 border-t border-white/10 pt-3 font-mono text-[11px] text-slate-400">
                API: {step.intent}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#10131C]/90 p-5">
        <h3 className="font-display text-base font-semibold text-slate-100">
          Device acceptance checklist
        </h3>
        <div className="mt-3 grid gap-2.5 text-sm text-slate-300 sm:grid-cols-2">
          <p>Leave OMEGA FLOAT and open Chrome, Messages, or Settings.</p>
          <p>Tap the floating power bubble to hide and restore the touchpad.</p>
          <p>Long-press and drag the power bubble anywhere within screen bounds.</p>
          <p>Slide on the trackpad and tap CLICK to activate real screen elements.</p>
          <p>Hold Scroll Up / Down to continuously scroll long pages.</p>
          <p>Tap Back, Home, and Recent Apps to trigger system navigation.</p>
        </div>
      </div>
    </div>
  );
};
