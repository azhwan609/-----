import React from 'react';
import { Check, Copy, Download, FileCode2, FolderOpen } from 'lucide-react';
import { ALL_ANDROID_FILES, type AndroidProjectFile } from '../data/androidProject';

interface AndroidProjectExplorerProps {
  accent: string;
  downloading: boolean;
  onDownloadZip: () => void;
}

const GROUPS: AndroidProjectFile['group'][] = [
  'Build & CI',
  'Manifest & Resources',
  'Core & Data',
  'Services & Engine',
  'UI & Overlays',
];

export const AndroidProjectExplorer: React.FC<AndroidProjectExplorerProps> = ({
  accent,
  downloading,
  onDownloadZip,
}) => {
  const [selectedPath, setSelectedPath] = React.useState(
    ALL_ANDROID_FILES.find((f) => f.path.endsWith('OmegaAccessibilityService.kt'))?.path ??
      ALL_ANDROID_FILES[0].path
  );
  const [copied, setCopied] = React.useState(false);

  const selectedFile =
    ALL_ANDROID_FILES.find((f) => f.path === selectedPath) ?? ALL_ANDROID_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Honest APK compilation disclosure & one-click export */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#10131C]/90 p-5 lg:flex-row lg:items-center">
        <div className="max-w-3xl space-y-1">
          <h2 className="font-display text-xl font-semibold text-slate-100">
            Complete Android Studio Kotlin project ({ALL_ANDROID_FILES.length} files)
          </h2>
          <p className="text-sm text-slate-400">
            This browser environment does not include Java, Gradle, or the Android SDK, so binary
            APK files cannot be compiled directly here. Download the full project ZIP below and
            build both Debug and Release APKs in Android Studio, via Gradle CLI, or automatically
            with the included GitHub Actions workflow.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadZip}
          disabled={downloading}
          className="flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-slate-950 transition-transform active:scale-95 disabled:opacity-60 whitespace-nowrap shrink-0"
          style={{ backgroundColor: accent }}
        >
          <Download className="h-4 w-4" />
          {downloading ? 'Packaging ZIP...' : 'Download Android ZIP'}
        </button>
      </div>

      {/* Build & APK instructions strip */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#10131C]/90 p-4">
          <p className="font-display text-sm font-semibold text-slate-100">
            01. Android Studio APK build
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Extract ZIP, open the OmegaFloat folder in Android Studio Ladybug+, let Gradle sync,
            then choose Build → Build APK(s) for Debug or Generate Signed APK for Release.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#10131C]/90 p-4">
          <p className="font-display text-sm font-semibold text-slate-100">
            02. Gradle CLI &amp; ADB install
          </p>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-black/50 p-2.5 font-mono text-[11px] text-slate-300">
{`gradle :app:assembleDebug
gradle :app:assembleRelease
adb install -r app/build/outputs/apk/debug/app-debug.apk`}
          </pre>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#10131C]/90 p-4">
          <p className="font-display text-sm font-semibold text-slate-100">
            03. Cloud APK via GitHub Actions
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Push the extracted folder to GitHub. The included{' '}
            <span className="font-mono text-slate-200">.github/workflows/build-apk.yml</span>{' '}
            compiles and uploads both Debug and Release APKs as downloadable artifacts.
          </p>
        </div>
      </div>

      {/* IDE Split Explorer */}
      <div className="grid min-h-[540px] overflow-hidden rounded-2xl border border-white/10 bg-[#0D1018] lg:grid-cols-[300px_1fr]">
        {/* File Tree */}
        <aside className="omega-scroll max-h-[600px] overflow-y-auto border-b border-white/10 bg-[#10131C] p-3 lg:border-b-0 lg:border-r">
          {GROUPS.map((group) => {
            const files = ALL_ANDROID_FILES.filter((f) => f.group === group);
            if (!files.length) return null;
            return (
              <div key={group} className="mb-4 last:mb-0">
                <div className="mb-1.5 flex items-center gap-1.5 px-2 text-xs font-semibold text-slate-400">
                  <FolderOpen className="h-3.5 w-3.5" />
                  <span>{group}</span>
                </div>
                <div className="space-y-0.5">
                  {files.map((file) => {
                    const name = file.path.split('/').pop() ?? file.path;
                    const active = file.path === selectedPath;
                    return (
                      <button
                        key={file.path}
                        type="button"
                        onClick={() => setSelectedPath(file.path)}
                        className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                          active
                            ? 'bg-white/12 font-medium text-white'
                            : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-200'
                        }`}
                      >
                        <FileCode2
                          className="h-3.5 w-3.5 shrink-0"
                          style={{ color: active ? accent : '#64748b' }}
                        />
                        <span className="truncate font-mono">{name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </aside>

        {/* Source viewer */}
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#111520] px-4 py-3">
            <div className="min-w-0">
              <p className="truncate font-mono text-xs font-medium text-slate-100">
                {selectedFile.path}
              </p>
              <p className="truncate text-xs text-slate-400">{selectedFile.summary}</p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-blue-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy file'}
            </button>
          </div>

          <pre className="omega-scroll max-h-[540px] flex-1 overflow-auto p-4 font-mono text-[12px] leading-relaxed text-slate-200">
            <code>{selectedFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
