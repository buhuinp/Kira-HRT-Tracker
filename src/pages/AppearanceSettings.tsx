import React, { useMemo, useRef, useState } from 'react';
import Icon from '../components/Icon';
import Switch from '../components/Switch';
import { ColorPickerSheet } from '../components/ColorPickerSheet';
import { Check, Palette, Sparkles } from '../icons';
import { useTranslation } from '../contexts/LanguageContext';
import { AppTheme, ChartStyle, KEY_COLOR_PRESETS, KeyColor } from '../constants';
import {
    getAndroidDynamicSeedColor,
    isAndroidDynamicColorSupported,
    isCustomHexColor,
    resolveSeedHex,
} from '../utils/materialTheme';
import { PRISM_FONTS, type PrismThemeSettings } from '../utils/prismTheme';
import { HeaderBack, SegmentedList, SegmentedListItem } from '../ui/proto';

interface AppearanceSettingsProps {
    theme: AppTheme;
    setTheme: (theme: AppTheme) => void;
    keyColor: KeyColor;
    setKeyColor: (color: KeyColor) => void;
    chartStyle: ChartStyle;
    setChartStyle: (s: ChartStyle) => void;
    readingDecimals: boolean;
    setReadingDecimals: (v: boolean) => void;
    prismTheme: PrismThemeSettings;
    setPrismTheme: (fn: (prev: PrismThemeSettings) => PrismThemeSettings) => void;
    onBack: () => void;
}

const ColorDot: React.FC<{ hex: string; selected: boolean; onClick: () => void; label: string }> = ({
    hex, selected, onClick, label,
}) => (
    <button
        type="button"
        aria-label={label}
        aria-pressed={selected}
        onClick={onClick}
        style={{
            width: 42,
            height: 42,
            padding: 0,
            borderRadius: '50%',
            border: selected ? '3px solid var(--on)' : '1px solid var(--out)',
            background: hex,
            display: 'grid',
            placeItems: 'center',
            color: '#fff',
            cursor: 'pointer',
            flexShrink: 0,
            boxShadow: selected ? '0 0 0 3px var(--bg), 0 0 0 5px var(--pri)' : 'none',
        }}
    >
        {selected && <Icon icon={Check} size={18} />}
    </button>
);

const AppearanceSettings: React.FC<AppearanceSettingsProps> = ({
    theme, setTheme, keyColor, setKeyColor,
    chartStyle, setChartStyle,
    readingDecimals, setReadingDecimals,
    prismTheme, setPrismTheme, onBack,
}) => {
    const { t } = useTranslation();
    const [pickerOpen, setPickerOpen] = useState(false);
    const [showFonts, setShowFonts] = useState(false);
    const [fontQuery, setFontQuery] = useState('');
    const beforePickerRef = useRef<KeyColor>(keyColor);
    const lastManualColorRef = useRef<KeyColor>(keyColor === 'dynamic' ? 'blue' : keyColor);
    if (keyColor !== 'dynamic') lastManualColorRef.current = keyColor;

    const isDark = theme === 'dark' || (
        theme === 'system' && typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches
    );
    const dynamicSupported = isAndroidDynamicColorSupported();
    const dynamicSeed = getAndroidDynamicSeedColor();
    const isDynamic = keyColor === 'dynamic';
    const isCustom = isCustomHexColor(keyColor);
    const activeSeedHex = resolveSeedHex(keyColor);
    const activeColorLabel = isDynamic
        ? t('settings.key_color.dynamic')
        : isCustom
            ? `${t('settings.key_color.custom')} · ${keyColor.toUpperCase()}`
            : t(`settings.key_color.${keyColor}`);

    const presetSwatches = useMemo(
        () => KEY_COLOR_PRESETS.map(p => ({ ...p, hex: p.seed })),
        [],
    );

    const setPrism = (patch: Partial<PrismThemeSettings>) => {
        setPrismTheme(prev => ({ ...prev, ...patch }));
    };

    const handleDynamicToggle = (enabled: boolean) => {
        if (enabled) {
            setKeyColor('dynamic');
        } else {
            const fallback = lastManualColorRef.current;
            setKeyColor(fallback === 'dynamic' ? 'blue' : fallback);
        }
    };

    if (showFonts) {
        const fonts = ['', ...PRISM_FONTS.filter(f => f !== '')].filter(f =>
            fontQuery.trim() === '' || (f || '默认').toLowerCase().includes(fontQuery.trim().toLowerCase())
        );
        return (
            <div className="pg on" style={{ maxWidth: 720, marginInline: 'auto', width: '100%' }}>
                <HeaderBack title="字体" onBack={() => setShowFonts(false)} backLabel={t('core.back')} />
                <SegmentedList label="字体">
                    {fonts.map(f => (
                        <SegmentedListItem
                            key={f || 'default'}
                            title={<span style={{ fontFamily: f ? `"${f}", system-ui, sans-serif` : undefined }}>{f || '默认'}</span>}
                            active={prismTheme.fontFamily === f}
                            trailing={prismTheme.fontFamily === f ? <Icon icon={Check} size={20} /> : undefined}
                            onClick={() => {
                                setPrism({ fontFamily: f });
                                setShowFonts(false);
                            }}
                        />
                    ))}
                </SegmentedList>
                <div style={{ position: 'sticky', bottom: 8, marginTop: 12 }}>
                    <input
                        value={fontQuery}
                        onChange={e => setFontQuery(e.target.value)}
                        placeholder="搜索字体"
                        style={{
                            width: '100%', height: 48, borderRadius: 24, border: '1px solid var(--out)',
                            background: 'var(--sch)', color: 'var(--on)', padding: '0 18px', fontSize: 15,
                            outline: 'none',
                        }}
                    />
                </div>
            </div>
        );
    }

    const radioList = (
        options: { value: string; label: string }[],
        value: string,
        onPick: (v: string) => void,
    ) => (
        <SegmentedList>
            {options.map(o => {
                const active = value === o.value;
                return (
                    <SegmentedListItem
                        key={o.value}
                        title={o.label}
                        active={active}
                        leadingTone={active ? 'primary' : 'default'}
                        trailing={active ? <Icon icon={Check} size={20} /> : undefined}
                        aria-pressed={active}
                        onClick={() => onPick(o.value)}
                    />
                );
            })}
        </SegmentedList>
    );

    const textScale = prismTheme.textScaleMode === 'custom' ? prismTheme.textScale : 1;

    return (
        <div className="pg on" style={{ maxWidth: 720, marginInline: 'auto', width: '100%' }}>
            <HeaderBack title="主题" onBack={onBack} backLabel={t('core.back')} />

            {/* Mini phone preview */}
            <div className="li" style={{ cursor: 'default', padding: 18, justifyContent: 'center' }}>
                <div style={{
                    width: 150, height: 190, borderRadius: 26, background: 'var(--sch)', padding: 12,
                    display: 'flex', flexDirection: 'column', gap: 8,
                }}>
                    <div style={{ width: 70, height: 8, borderRadius: 4, background: 'var(--on)' }} />
                    <div style={{ width: 100, height: 6, borderRadius: 3, background: 'var(--out)' }} />
                    <div style={{ display: 'flex', gap: 6 }}>
                        <div style={{ flex: 1, height: 34, borderRadius: 10, background: 'var(--pri)' }} />
                        <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--pri)' }} />
                    </div>
                    <div style={{ height: 28, borderRadius: 8, background: 'var(--pric)' }} />
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'var(--pri)' }} />
                        <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'var(--out)' }} />
                    </div>
                    <div style={{ flex: 1 }} />
                    <div style={{ display: 'flex', justifyContent: 'space-around' }}>
                        {[0, 1, 2, 3].map(i => (
                            <div key={i} style={{ width: 8, height: 8, borderRadius: '50%', background: i === 0 ? 'var(--pri)' : 'var(--out)' }} />
                        ))}
                    </div>
                </div>
            </div>

            <div className="lab">主题模式</div>
            {radioList(
                [
                    { value: 'system', label: '自动' },
                    { value: 'light', label: '浅色' },
                    { value: 'dark', label: '深色' },
                ],
                theme,
                v => setTheme(v as AppTheme),
            )}

            <div className="lab">纯黑模式</div>
            {radioList(
                [
                    { value: 'standard', label: '标准' },
                    { value: 'pure', label: '纯黑' },
                ],
                prismTheme.pureBlack,
                v => setPrism({ pureBlack: v as PrismThemeSettings['pureBlack'] }),
            )}

            <div className="lab">主题色彩</div>
            <SegmentedList>
                <div className="li" style={{ cursor: 'default', flexDirection: 'column', alignItems: 'stretch', gap: 14, paddingBlock: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
                        <div className="ic"><Icon icon={Palette} size={20} /></div>
                        <div className="t">
                            <b>{activeColorLabel}</b>
                            <span className="s">{t('settings.key_color.palette_desc')}</span>
                        </div>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingInline: 2 }}>
                        {presetSwatches.map(({ id, hex }) => (
                            <ColorDot
                                key={id}
                                hex={hex}
                                selected={keyColor === id}
                                label={t(`settings.key_color.${id}`)}
                                onClick={() => setKeyColor(id)}
                            />
                        ))}
                        {isCustom && (
                            <ColorDot
                                hex={activeSeedHex}
                                selected
                                label={t('settings.key_color.custom')}
                                onClick={() => setPickerOpen(true)}
                            />
                        )}
                        <button
                            type="button"
                            aria-label="自定义颜色"
                            onClick={() => { beforePickerRef.current = keyColor; setPickerOpen(true); }}
                            style={{
                                width: 42, height: 42, borderRadius: '50%', border: '1px dashed var(--out)',
                                background: 'transparent', color: 'var(--on)', fontSize: 22, cursor: 'pointer',
                            }}
                        >+</button>
                    </div>
                    {dynamicSupported && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <Icon icon={Sparkles} size={18} />
                            <div style={{ flex: 1 }}>
                                <b>{t('settings.key_color.dynamic')}</b>
                                <span className="s">{dynamicSeed ? t('settings.key_color.dynamic_desc') : t('settings.key_color.dynamic_unsupported')}</span>
                            </div>
                            <Switch checked={isDynamic} onChange={handleDynamicToggle} />
                        </div>
                    )}
                </div>
            </SegmentedList>

            <div className="lab">配色风格</div>
            {radioList(
                [
                    { value: 'vivid', label: '鲜明' },
                    { value: 'tinted', label: '着色' },
                    { value: 'soft', label: '柔和' },
                    { value: 'monochrome', label: '单色' },
                ],
                prismTheme.colorStyle,
                v => setPrism({ colorStyle: v as PrismThemeSettings['colorStyle'] }),
            )}

            <div className="lab">底栏</div>
            {radioList(
                [
                    { value: 'floating', label: '悬浮' },
                    { value: 'fixed', label: '固定' },
                ],
                prismTheme.navStyle,
                v => setPrism({ navStyle: v as PrismThemeSettings['navStyle'] }),
            )}

            <div className="lab">选项卡动画</div>
            {radioList(
                [
                    { value: 'slide', label: '滑动' },
                    { value: 'fade', label: '淡入' },
                ],
                prismTheme.tabAnimation,
                v => setPrism({ tabAnimation: v as PrismThemeSettings['tabAnimation'] }),
            )}

            <div className="lab">液态玻璃</div>
            {radioList(
                [
                    { value: 'none', label: '无' },
                    { value: 'standard', label: '标准' },
                    { value: 'ultra', label: '极致' },
                ],
                prismTheme.glassMode,
                v => setPrism({ glassMode: v as PrismThemeSettings['glassMode'] }),
            )}

            <div className="lab">字体</div>
            <SegmentedList>
                <SegmentedListItem
                    title="字体"
                    trailing={<span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{prismTheme.fontFamily || '默认'}<span>›</span></span>}
                    onClick={() => setShowFonts(true)}
                />
            </SegmentedList>

            <div className="lab">文本缩放</div>
            <div style={{ display: 'flex', gap: 8 }}>
                {[
                    { value: 'system', label: '跟随系统' },
                    { value: 'custom', label: '自定义' },
                ].map(o => {
                    const active = prismTheme.textScaleMode === o.value;
                    return (
                        <button
                            key={o.value}
                            type="button"
                            className={active ? 'btn' : 'btn t'}
                            style={{ flex: 1, minWidth: 0 }}
                            onClick={() => setPrism({ textScaleMode: o.value as PrismThemeSettings['textScaleMode'] })}
                        >{o.label}</button>
                    );
                })}
            </div>
            {prismTheme.textScaleMode === 'custom' && (
                <div className="li" style={{ cursor: 'default', flexDirection: 'column', alignItems: 'stretch', gap: 10, paddingBlock: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <b style={{ fontSize: 16 }}>Aa</b>
                        <span className="s">{Math.round(textScale * 100)}%</span>
                    </div>
                    <span className="s">应用内的文字将以这个大小显示</span>
                    <input
                        type="range"
                        min={0.85}
                        max={1.4}
                        step={0.05}
                        value={textScale}
                        onChange={e => setPrism({ textScale: Number(e.target.value) })}
                        style={{ width: '100%' }}
                    />
                    <div style={{ display: 'flex', gap: 8 }}>
                        {[
                            { label: '无', v: 0.9 },
                            { label: '标准', v: 1.0 },
                            { label: '极致', v: 1.15 },
                        ].map(p => (
                            <button
                                key={p.label}
                                type="button"
                                className={Math.abs(textScale - p.v) < 0.01 ? 'btn' : 'btn t'}
                                style={{ flex: 1, minWidth: 0 }}
                                onClick={() => setPrism({ textScale: p.v })}
                            >{p.label}</button>
                        ))}
                    </div>
                </div>
            )}

            <div className="lab">{t('settings.chart_style')}</div>
            {radioList(
                [
                    { value: 'line', label: '曲线' },
                    { value: '1d', label: 'K 线' },
                ],
                chartStyle,
                v => setChartStyle(v as ChartStyle),
            )}

            <SegmentedList>
                <div className="li" style={{ cursor: 'default' }}>
                    <div className="ic"><Icon icon={Sparkles} size={20} /></div>
                    <div className="t">
                        <b>读数显示小数</b>
                        <span className="s">关闭后只显示整数</span>
                    </div>
                    <Switch checked={readingDecimals} onChange={setReadingDecimals} />
                </div>
            </SegmentedList>

            <ColorPickerSheet
                open={pickerOpen}
                initialHex={activeSeedHex}
                isDark={isDark}
                onPreview={hex => setKeyColor(hex)}
                onApply={hex => { setKeyColor(hex); setPickerOpen(false); }}
                onCancel={() => { setKeyColor(beforePickerRef.current); setPickerOpen(false); }}
            />
        </div>
    );
};

export default AppearanceSettings;
