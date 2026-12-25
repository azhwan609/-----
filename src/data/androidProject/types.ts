export interface AndroidProjectFile {
  path: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'yaml' | 'markdown' | 'properties' | 'gitignore';
  group: 'Build & CI' | 'Manifest & Resources' | 'Core & Data' | 'Services & Engine' | 'UI & Overlays';
  summary: string;
  content: string;
}
