import React from 'react';
import { Download } from 'lucide-react';
import { AndroidProjectExplorer } from './components/AndroidProjectExplorer';
import { ControlRail } from './components/ControlRail';
import { PermissionsView } from './components/PermissionsView';
import { PhoneSimulator } from './components/PhoneSimulator';
import { downloadAndroidProjectZip } from './data/androidProject';
import {
  DEFAULT_CONFIG,
  loadConfig,
  saveConfig,
  THEMES,
  type AppTab,
  type OmegaConfig,
} from './lib/omegaConfig';

export default function App() {
  const [tab, setTab] = React.useState<AppTab>('controller');
  const [config, setConfig] = React.useState<OmegaConfig>(() => loadConfig());
  const [landscape, setLandscape] = React.useState(false);
  const [keyboardOpen, setKeyboardOpen] = React.useState(false);
  const [downloading, setDownloading] = React.useState(false);
  const [showReference, setShowReference] = React.useState(false);

  const theme = THEMES[config.theme];

  React.useEffect(() => {
    saveConfig(config);
  }, [config]);

  const updateConfig = React.useCallback((patch: Partial<OmegaConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleReset = React.useCallback(() => {
    setConfig(DEFAULT_CONFIG);
  }, []);

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      await downloadAndroidProjectZip();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090B10] text-[#EEF1F7]">
      {/* Subtle atmospheric accent glow anchored top-left */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[360px] opacity-40"
        style={{
          background: `radial-gradient(60% 100% at 22% 0%, ${theme.accent}24 0%, transparent 70%), radial-gradient(45% 90% at 80% 0%, ${theme.secondary}1c 0%, transparent 70%)`,
        }}
      />

      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090B10]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6">
          <button
            type="button"
            onClick={() => setTab('controller')}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            OMEGA FLOAT
          </button>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-400 md:flex">
            {(
              [
                ['controller', 'Controller'],
                ['customize', 'Customize'],
                ['permissions', 'Permissions'],
                ['project', 'Android Project'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                  tab === id
                    ? 'border-current text-white'
                    : 'border-transparent hover:text-slate-200'
                }`}
                style={tab === id ? { borderColor: theme.accent } : undefined}
              >
                {label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={downloading}
            className="flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-slate-950 transition-transform active:scale-95 disabled:opacity-60 whitespace-nowrap shrink-0"
            style={{ backgroundColor: theme.accent }}
          >
            <Download className="h-3.5 w-3.5" />
            {downloading ? 'Packaging...' : 'Download ZIP'}
          </button>
        </div>

        {/* Mobile nav row */}
        <nav className="flex items-center gap-4 overflow-x-auto border-t border-white/5 px-6 py-2 text-xs font-medium text-slate-400 md:hidden">
          {(
            [
              ['controller', 'Controller'],
              ['customize', 'Customize'],
              ['permissions', 'Permissions'],
              ['project', 'Project'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`whitespace-nowrap shrink-0 ${tab === id ? 'text-white' : ''}`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="relative mx-auto max-w-7xl px-6 py-8">
        {(tab === 'controller' || tab === 'customize') && (
          <div className="space-y-8">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div className="max-w-2xl space-y-2">
                <h1 className="font-display text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  System-wide floating touchpad &amp; cursor for Android
                </h1>
                <p className="text-sm leading-relaxed text-slate-400">
                  Interactive layout studio for the complete native Kotlin Android project included
                  under <span className="font-mono text-slate-300">Android Project</span>. Slide on
                  the touchpad, tap CLICK, drag the power bubble, or toggle landscape and keyboard
                  behavior.
                </p>
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-400">
                <button
                  type="button"
                  onClick={() => setShowReference((v) => !v)}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.08] whitespace-nowrap shrink-0"
                >
                  {showReference ? 'Hide Reference' : 'Compare Reference'}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('project')}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.08] whitespace-nowrap shrink-0"
                >
                  Browse Kotlin Source
                </button>
              </div>
            </div>

            {showReference && (
              <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-[#10131C]/90 p-5 sm:flex-row">
                <img
                  src="/assets/aistudio/IMG_________________2b987466.jpg"
                  alt="Uploaded touchpad customize reference layout"
                  referrerPolicy="no-referrer"
                  className="h-64 w-auto rounded-xl border border-white/10 object-contain"
                />
                <div className="space-y-2 text-sm text-slate-300">
                  <h2 className="font-display text-base font-semibold text-white">
                    Layout mapping from reference
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-400">
                    Top row maps Settings, move left (&laquo;), move right (&raquo;), and the
                    upper-right CLICK button. Left rail maps Center pointer and Scroll down; right
                    rail maps Scroll up and Scroll down. Bottom row maps Gesture/Drag, Back, Home,
                    and Recent Apps.
                  </p>
                  <p className="text-xs leading-relaxed text-slate-400">
                    Note: APK compilation requires Java, Gradle, and the Android SDK, which are not
                    installed in this web environment. Use Download ZIP to compile Debug and Release
                    APKs locally or via the included GitHub Actions workflow.
                  </p>
                </div>
              </div>
            )}

            <div
              className={`grid items-start gap-8 ${
                tab === 'customize'
                  ? 'lg:grid-cols-[1.15fr_0.85fr]'
                  : 'lg:grid-cols-[1.2fr_0.8fr]'
              }`}
            >
              <div className="flex justify-center overflow-x-auto rounded-2xl border border-white/10 bg-[#0C0F16]/80 px-4 py-8">
                <PhoneSimulator
                  config={config}
                  theme={theme}
                  landscape={landscape}
                  keyboardOpen={keyboardOpen}
                  onOpenCustomize={() => setTab('customize')}
                />
              </div>

              <ControlRail
                config={config}
                landscape={landscape}
                keyboardOpen={keyboardOpen}
                onUpdate={updateConfig}
                onToggleLandscape={setLandscape}
                onToggleKeyboard={setKeyboardOpen}
                onReset={handleReset}
              />
            </div>
          </div>
        )}

        {tab === 'permissions' && <PermissionsView accent={theme.accent} />}

        {tab === 'project' && (
          <AndroidProjectExplorer
            accent={theme.accent}
            downloading={downloading}
            onDownloadZip={handleDownloadZip}
          />
        )}
      </main>

      <footer className="mt-12 border-t border-white/10 py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-slate-500">
          <span>OMEGA FLOAT · Native Kotlin Android Architecture · minSdk 26 / targetSdk 35</span>
          <span>No root required · Local SharedPreferences only</span>
        </div>
      </footer>
    </div>
  );
}
