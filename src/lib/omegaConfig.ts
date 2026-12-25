export type ThemeId = 'blue' | 'violet' | 'mono';
export type Handedness = 'right' | 'left';
export type ClickMode = 'single' | 'double' | 'long_press' | 'drag';
export type AppTab = 'controller' | 'customize' | 'permissions' | 'project';

export interface OmegaConfig {
  bubbleSize: number; // 40 - 96 dp
  bubbleOpacity: number; // 10 - 100 %
  touchpadScale: number; // 0.8 - 1.15
  touchpadOpacity: number; // 25 - 100 %
  cursorSpeed: number; // 0.4 - 3.0
  cursorSensitivity: number; // 0.4 - 3.0
  animationIntensity: number; // 0 - 1.5
  theme: ThemeId;
  handedness: Handedness;
  hideInLandscape: boolean;
  minimizeOnKeyboard: boolean;
  detachedClick: boolean;
  clickMode: ClickMode;
  autoHideSeconds: number;
}

export const DEFAULT_CONFIG: OmegaConfig = {
  bubbleSize: 52,
  bubbleOpacity: 92,
  touchpadScale: 1,
  touchpadOpacity: 92,
  cursorSpeed: 1.35,
  cursorSensitivity: 1.25,
  animationIntensity: 0.9,
  theme: 'blue',
  handedness: 'right',
  hideInLandscape: false,
  minimizeOnKeyboard: true,
  detachedClick: false,
  clickMode: 'single',
  autoHideSeconds: 0,
};

export interface ThemeTokens {
  id: ThemeId;
  label: string;
  accent: string;
  secondary: string;
  clickAccent: string;
  borderGlow: string;
  padTint: string;
  keyTint: string;
  iconTint: string;
}

export const THEMES: Record<ThemeId, ThemeTokens> = {
  blue: {
    id: 'blue',
    label: 'Electric Blue',
    accent: '#60A5FA',
    secondary: '#818CF8',
    clickAccent: '#F07178',
    borderGlow: 'rgba(96, 165, 250, 0.36)',
    padTint: 'rgba(18, 25, 42, 0.78)',
    keyTint: 'rgba(96, 165, 250, 0.14)',
    iconTint: '#F1F5F9',
  },
  violet: {
    id: 'violet',
    label: 'Violet',
    accent: '#A78BFA',
    secondary: '#60A5FA',
    clickAccent: '#F07178',
    borderGlow: 'rgba(167, 139, 250, 0.38)',
    padTint: 'rgba(24, 18, 40, 0.78)',
    keyTint: 'rgba(167, 139, 250, 0.16)',
    iconTint: '#F5F3FF',
  },
  mono: {
    id: 'mono',
    label: 'Monochrome',
    accent: '#E2E8F0',
    secondary: '#94A3B8',
    clickAccent: '#CBD5E1',
    borderGlow: 'rgba(255, 255, 255, 0.24)',
    padTint: 'rgba(20, 22, 27, 0.82)',
    keyTint: 'rgba(255, 255, 255, 0.08)',
    iconTint: '#F8FAFC',
  },
};

const STORAGE_KEY = 'omega_float_studio_config_v1';

export function loadConfig(): OmegaConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<OmegaConfig>;
    return { ...DEFAULT_CONFIG, ...parsed };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function saveConfig(cfg: OmegaConfig): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota errors
  }
}
