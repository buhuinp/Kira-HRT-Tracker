import {
    Hct,
    MaterialDynamicColors,
    SchemeTonalSpot,
    argbFromHex,
    hexFromArgb,
} from '@material/material-color-utilities';
import { KEY_COLOR_PRESETS, KeyColor, normalizeKeyColor } from '../constants';
import { loadPrismTheme } from './prismTheme';

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const DEFAULT_SEED = KEY_COLOR_PRESETS[0].seed;

interface NativeColorBridge {
    dynamicSeedColor?: () => string | null | undefined;
}

/**
 * Read the Android 12+ (API 31+) Material You wallpaper accent colour exposed
 * by `MainActivity.SafeArea.dynamicSeedColor()`. Returns null on Web and on
 * Android 11 and below.
 */
export function getAndroidDynamicSeedColor(): `#${string}` | null {
    if (typeof window === 'undefined') return null;
    try {
        const bridge = (window as unknown as { HrtSafeArea?: NativeColorBridge }).HrtSafeArea;
        const raw = bridge?.dynamicSeedColor?.();
        if (typeof raw === 'string' && HEX_RE.test(raw.trim())) {
            return raw.trim().toLowerCase() as `#${string}`;
        }
    } catch {
        // Ignore bridge errors and fall back cleanly.
    }
    return null;
}

/** True when running inside Android 12+ with native Material You wallpaper colour available. */
export function isAndroidDynamicColorSupported(): boolean {
    return getAndroidDynamicSeedColor() !== null;
}

/** Resolve any `KeyColor` setting to a concrete `#rrggbb` seed colour. */
export function resolveSeedHex(keyColor: KeyColor): `#${string}` {
    const normalized = normalizeKeyColor(keyColor);
    if (normalized === 'dynamic') {
        return getAndroidDynamicSeedColor() ?? DEFAULT_SEED;
    }
    if (normalized.startsWith('#')) {
        return normalized as `#${string}`;
    }
    return KEY_COLOR_PRESETS.find(p => p.id === normalized)?.seed ?? DEFAULT_SEED;
}

/** True when `keyColor` is a user-picked arbitrary hex colour (not a named preset or dynamic). */
export function isCustomHexColor(keyColor: KeyColor): keyColor is `#${string}` {
    return typeof keyColor === 'string' && HEX_RE.test(keyColor);
}

/**
 * Compute the 3-wedge Pixel-style preview swatch colours `[top, bottomLeft, bottomRight]`
 * using fixed high-chroma M3 tonal roles so swatches stay crisp and luminous on both
 * dark and light surfaces (matching Android 15 Wallpaper & Style).
 */
export function getSwatchTriad(seedHex: string, isDark: boolean): [string, string, string] {
    const safe = HEX_RE.test(seedHex) ? seedHex : DEFAULT_SEED;
    const scheme = new SchemeTonalSpot(Hct.fromInt(argbFromHex(safe)), isDark, 0.0);
    return isDark
        ? [
            hexFromArgb(MaterialDynamicColors.primaryFixedDim.getArgb(scheme)),
            hexFromArgb(MaterialDynamicColors.secondaryFixedDim.getArgb(scheme)),
            hexFromArgb(MaterialDynamicColors.tertiaryFixedDim.getArgb(scheme)),
        ]
        : [
            hexFromArgb(MaterialDynamicColors.primary.getArgb(scheme)),
            hexFromArgb(MaterialDynamicColors.primaryFixedDim.getArgb(scheme)),
            hexFromArgb(MaterialDynamicColors.tertiaryFixedDim.getArgb(scheme)),
        ];
}

/**
 * Generate and apply a complete Material Design 3 Expressive colour scheme
 * from `keyColor` onto `document.documentElement` using Google's official HCT
 * `SchemeTonalSpot` algorithm.
 *
 * Medical / semantic chart and status colours (`--ok`, `--warn`, `--err`,
 * `--color-m3-chart-*`) are intentionally untouched so hormone curves and lab
 * range advisories never drift with the user's wallpaper or theme tint.
 */
function rgb(hex: string): [number, number, number] {
    const h = hex.replace('#', '');
    const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
    return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

function mixHex(a: string, b: string, t: number): string {
    const [r1, g1, b1] = rgb(a);
    const [r2, g2, b2] = rgb(b);
    const to = (x: number, y: number) => Math.round(x * (1 - t) + y * t).toString(16).padStart(2, '0');
    return `#${to(r1, r2)}${to(g1, g2)}${to(b1, b2)}`;
}

function luminance(hex: string): number {
    const [r, g, b] = rgb(hex).map(v => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastText(hex: string): string {
    return luminance(hex) > 0.55 ? '#000000' : '#ffffff';
}

export function applyMaterialTheme(keyColor: KeyColor, isDark: boolean): void {
    if (typeof document === 'undefined') return;

    const seedHex = resolveSeedHex(keyColor);
    const scheme = new SchemeTonalSpot(Hct.fromInt(argbFromHex(seedHex)), isDark, 0.0);

    const hex = (role: { getArgb: (s: SchemeTonalSpot) => number }): string =>
        hexFromArgb(role.getArgb(scheme));

    const surface = hex(MaterialDynamicColors.surface);
    const surfaceDim = hex(MaterialDynamicColors.surfaceDim);
    const surfaceBright = hex(MaterialDynamicColors.surfaceBright);
    const scLowest = hex(MaterialDynamicColors.surfaceContainerLowest);
    const scLow = hex(MaterialDynamicColors.surfaceContainerLow);
    const sc = hex(MaterialDynamicColors.surfaceContainer);
    const scHigh = hex(MaterialDynamicColors.surfaceContainerHigh);
    const scHighest = hex(MaterialDynamicColors.surfaceContainerHighest);

    const primary = hex(MaterialDynamicColors.primary);
    const onPrimary = hex(MaterialDynamicColors.onPrimary);
    const primaryContainer = hex(MaterialDynamicColors.primaryContainer);
    const onPrimaryContainer = hex(MaterialDynamicColors.onPrimaryContainer);
    const primaryFixedDim = hex(MaterialDynamicColors.primaryFixedDim);

    const secondaryContainer = hex(MaterialDynamicColors.secondaryContainer);
    const onSecondaryContainer = hex(MaterialDynamicColors.onSecondaryContainer);

    const tertiary = hex(MaterialDynamicColors.tertiary);
    const onTertiary = hex(MaterialDynamicColors.onTertiary);
    const tertiaryContainer = hex(MaterialDynamicColors.tertiaryContainer);
    const onTertiaryContainer = hex(MaterialDynamicColors.onTertiaryContainer);
    const tertiaryFixedDim = hex(MaterialDynamicColors.tertiaryFixedDim);

    const onSurface = hex(MaterialDynamicColors.onSurface);
    const onSurfaceVariant = hex(MaterialDynamicColors.onSurfaceVariant);
    const outline = hex(MaterialDynamicColors.outline);
    const outlineVariant = hex(MaterialDynamicColors.outlineVariant);
    const inverseSurface = hex(MaterialDynamicColors.inverseSurface);
    const inverseOnSurface = hex(MaterialDynamicColors.inverseOnSurface);
    const inversePrimary = hex(MaterialDynamicColors.inversePrimary);

    const prism = loadPrismTheme();
    const pure = prism.pureBlack === 'pure';
    const style = prism.colorStyle;
    const light = !isDark;
    // prism_ui surfaces: pure white in light, pure black (or standard dark) in dark.
    const surfaceHex = light ? '#ffffff' : (pure ? '#000000' : '#121212');
    const surfaceDimHex = light ? '#ffffff' : (pure ? '#000000' : '#121212');
    const surfaceBrightHex = light ? '#ffffff' : (pure ? '#141414' : '#1c1c1e');
    const scLowestHex = light ? '#ffffff' : (pure ? '#000000' : '#0a0a0a');
    const scLowHex = light ? '#ffffff' : (pure ? '#080808' : '#161616');
    const scHex = light ? '#ffffff' : (pure ? '#000000' : '#121212');
    const scHighHex = light ? '#f4f4f4' : (pure ? '#141414' : '#242424');
    const scHighestHex = light ? '#ededed' : (pure ? '#1e1e1e' : '#2e2e2e');

    let bg = surfaceHex;
    if (style === 'tinted') {
        bg = mixHex(seedHex, surfaceHex, light ? 0.94 : 0.9);
    }
    let pri = primary;
    let onpri = onPrimary;
    let pric = primaryContainer;
    let onpric = onPrimaryContainer;
    let secc = secondaryContainer;
    let onsecc = onSecondaryContainer;
    let terc = tertiaryContainer;
    let onterc = onTertiaryContainer;
    if (style === 'vivid') {
        pri = seedHex;
        onpri = contrastText(seedHex);
        pric = mixHex(seedHex, bg, light ? 0.84 : 0.72);
        onpric = contrastText(pric);
        secc = mixHex(seedHex, bg, light ? 0.88 : 0.78);
        onsecc = contrastText(secc);
        terc = mixHex(seedHex, bg, light ? 0.9 : 0.82);
        onterc = contrastText(terc);
    } else if (style === 'monochrome') {
        pri = light ? '#1c1c1e' : '#f2f2f7';
        onpri = light ? '#ffffff' : '#000000';
        pric = light ? '#e5e5ea' : '#2c2c2e';
        onpric = light ? '#1c1c1e' : '#f2f2f7';
        secc = light ? '#f2f2f7' : '#1c1c1e';
        onsecc = light ? '#1c1c1e' : '#f2f2f7';
        terc = secc;
        onterc = onsecc;
    }

    const root = document.documentElement;
    const vars: Record<string, string> = {
        // M3 Expressive core tokens (src/m3e.css)
        '--stage': light ? '#ffffff' : (pure ? '#000000' : '#121212'),
        '--st-ink': onSurface,
        '--st-sub': onSurfaceVariant,
        '--bg': bg,
        '--sc': light ? '#ffffff' : (pure ? '#000000' : '#1c1c1e'),
        '--sch': light ? '#f7f7f8' : (pure ? '#141414' : '#242424'),
        '--sch-h': light ? '#efeff1' : (pure ? '#1e1e1e' : '#2e2e2e'),
        '--pri': pri,
        '--onpri': onpri,
        '--pric': pric,
        '--onpric': onpric,
        '--secc': secc,
        '--onsecc': onsecc,
        '--terc': terc,
        '--onterc': onterc,
        '--on': onSurface,
        '--var': onSurfaceVariant,
        '--out': outline,

        // Legacy / Tailwind M3 tokens (src/index.css)
        '--color-m3-primary': pri,
        '--color-m3-primary-light': isDark ? pri : pri,
        '--color-m3-primary-container': pric,
        '--color-m3-on-primary': onpri,
        '--color-m3-on-primary-container': onpric,

        '--color-m3-accent': terc,
        '--color-m3-accent-light': isDark ? terc : terc,
        '--color-m3-accent-container': terc,
        '--color-m3-on-accent': onterc,
        '--color-m3-on-accent-container': onterc,

        '--color-m3-surface': surfaceHex,
        '--color-m3-surface-dim': surfaceDimHex,
        '--color-m3-surface-bright': surfaceBrightHex,
        '--color-m3-surface-container-lowest': scLowestHex,
        '--color-m3-surface-container-low': scLowHex,
        '--color-m3-surface-container': scHex,
        '--color-m3-surface-container-high': scHighHex,
        '--color-m3-surface-container-highest': scHighestHex,
        '--color-m3-on-surface': onSurface,
        '--color-m3-on-surface-variant': onSurfaceVariant,
        '--color-m3-outline': outline,
        '--color-m3-outline-variant': outlineVariant,
        '--color-m3-inverse-surface': inverseSurface,
        '--color-m3-inverse-on-surface': inverseOnSurface,
        '--color-m3-inverse-primary': inversePrimary,
    };

    for (const [prop, value] of Object.entries(vars)) {
        root.style.setProperty(prop, value);
    }

    // Keep legacy class flag synced for any consumer inspecting `.key-blue`.
    root.classList.toggle('key-blue', keyColor === 'blue');

    // Sync browser / PWA status bar tint with the active surface.
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
        metaTheme.setAttribute('content', surfaceHex);
    }
}
