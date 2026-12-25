import JSZip from 'jszip';
import { gradleFiles } from './gradleFiles';
import { kotlinCoreFiles } from './kotlinCore';
import { kotlinServiceFiles } from './kotlinServices';
import { kotlinUiFiles } from './kotlinUi';
import { manifestAndResFiles } from './manifestAndRes';
import type { AndroidProjectFile } from './types';

export type { AndroidProjectFile };

export const ALL_ANDROID_FILES: AndroidProjectFile[] = [
  ...gradleFiles,
  ...manifestAndResFiles,
  ...kotlinCoreFiles,
  ...kotlinServiceFiles,
  ...kotlinUiFiles,
];

export async function downloadAndroidProjectZip(): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder('OmegaFloat');
  if (!root) return;

  for (const file of ALL_ANDROID_FILES) {
    root.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'OmegaFloat-Android-Kotlin-Project.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
