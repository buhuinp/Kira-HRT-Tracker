/**
 * prism_ui-style theme settings layered on top of Kira's existing theme system.
 * Stored in localStorage and applied as data attributes / CSS variables on <html>.
 */
export type PrismPureBlack = 'standard' | 'pure';
export type PrismColorStyle = 'vivid' | 'tinted' | 'soft' | 'monochrome';
export type PrismNavStyle = 'floating' | 'fixed';
export type PrismTabAnim = 'slide' | 'fade';
export type PrismGlassMode = 'none' | 'standard' | 'ultra';
export type PrismTextScaleMode = 'system' | 'custom';

export interface PrismThemeSettings {
    pureBlack: PrismPureBlack;
    colorStyle: PrismColorStyle;
    navStyle: PrismNavStyle;
    tabAnimation: PrismTabAnim;
    glassMode: PrismGlassMode;
    fontFamily: string;
    textScaleMode: PrismTextScaleMode;
    textScale: number;
}

const KEYS = {
    pureBlack: 'prism-pure-black',
    colorStyle: 'prism-color-style',
    navStyle: 'prism-nav-style',
    tabAnimation: 'prism-tab-anim',
    glassMode: 'prism-glass',
    fontFamily: 'prism-font',
    textScaleMode: 'prism-text-scale-mode',
    textScale: 'prism-text-scale',
} as const;

const DEFAULT_SETTINGS: PrismThemeSettings = {
    pureBlack: 'pure',
    colorStyle: 'vivid',
    navStyle: 'floating',
    tabAnimation: 'slide',
    glassMode: 'ultra',
    fontFamily: '',
    textScaleMode: 'system',
    textScale: 1,
};

export const PRISM_FONTS: readonly string[] = [
    '', 'casual', 'cursive', 'monospace', 'op-sans-en', 'osans-solid-digits',
    'roboto-flex', 'sans-serif', 'sans-serif-condensed', 'SANS-SERIF-SMALLCAPS',
    'serif', 'serif-monospace', 'Source Sans Pro', 'system-ui',
];

function read(key: string): string | null {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

export function loadPrismTheme(): PrismThemeSettings {
    const pureBlack = read(KEYS.pureBlack);
    const colorStyle = read(KEYS.colorStyle);
    const navStyle = read(KEYS.navStyle);
    const tabAnimation = read(KEYS.tabAnimation);
    const glassMode = read(KEYS.glassMode);
    const fontFamily = read(KEYS.fontFamily);
    const textScaleMode = read(KEYS.textScaleMode);
    const scale = Number(read(KEYS.textScale));
    return {
        pureBlack: pureBlack === 'standard' ? 'standard' : 'pure',
        colorStyle: colorStyle === 'tinted' || colorStyle === 'soft' || colorStyle === 'monochrome'
            ? colorStyle : 'vivid',
        navStyle: navStyle === 'fixed' ? 'fixed' : 'floating',
        tabAnimation: tabAnimation === 'fade' ? 'fade' : 'slide',
        glassMode: glassMode === 'none' || glassMode === 'standard' ? glassMode : 'ultra',
        fontFamily: fontFamily ?? '',
        textScaleMode: textScaleMode === 'custom' ? 'custom' : 'system',
        textScale: Number.isFinite(scale) && scale >= 0.8 && scale <= 1.5 ? scale : 1,
    };
}

export function savePrismTheme(settings: PrismThemeSettings): void {
    try {
        localStorage.setItem(KEYS.pureBlack, settings.pureBlack);
        localStorage.setItem(KEYS.colorStyle, settings.colorStyle);
        localStorage.setItem(KEYS.navStyle, settings.navStyle);
        localStorage.setItem(KEYS.tabAnimation, settings.tabAnimation);
        localStorage.setItem(KEYS.glassMode, settings.glassMode);
        localStorage.setItem(KEYS.fontFamily, settings.fontFamily);
        localStorage.setItem(KEYS.textScaleMode, settings.textScaleMode);
        localStorage.setItem(KEYS.textScale, String(settings.textScale));
    } catch {
        // storage disabled — the current session still uses the in-memory value
    }
}

export function applyPrismTheme(settings: PrismThemeSettings): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.dataset.prismPureBlack = settings.pureBlack;
    root.dataset.prismColorStyle = settings.colorStyle;
    root.dataset.prismNav = settings.navStyle;
    root.dataset.prismTabAnim = settings.tabAnimation;
    root.dataset.prismGlass = settings.glassMode;
    root.style.setProperty('--prism-text-scale', String(settings.textScaleMode === 'custom' ? settings.textScale : 1));
    root.style.setProperty('--prism-font', settings.fontFamily);
}

export function defaultPrismTheme(): PrismThemeSettings {
    return { ...DEFAULT_SETTINGS };
}
