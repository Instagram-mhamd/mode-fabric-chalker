import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Hand,
  Package,
  RefreshCw,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { ITEM_LABELS_AR, ItemSprite, McItemId, ShulkerIcon } from './ItemSprite';
import { ModConfig } from '../data/modFiles';

interface ShulkerSlotItem {
  slot: number;
  item: McItemId;
  count: number;
  customName?: string;
}

interface SimulatedShulker {
  id: string;
  label: string;
  seller: string;
  priceNum: number;
  price: string;
  baseMedian: number;
  baseSamples: number;
  baseDays: number;
  dailyTrendPct: number;
  shopBuy?: number;
  shopSell?: number;
  colorHex: string;
  colorName: string;
  mode: 'ah' | 'world';
  lore: string[];
  items: ShulkerSlotItem[];
  verdict: 'scam_junk' | 'scam_empty' | 'safe' | 'normal';
  verdictSummaryAr: string;
  verdictSummaryEn: string;
}

const SIMULATED_SHULKERS: SimulatedShulker[] = [
  {
    id: 'fake-ultra',
    label: '1 الترا — عرض خاص',
    seller: 'xKareem_PvP',
    priceNum: 4_500_000,
    price: '4,500,000',
    baseMedian: 6_200_000,
    baseSamples: 24,
    baseDays: 6,
    dailyTrendPct: -4,
    colorHex: '#A855F7',
    colorName: 'أرجواني',
    mode: 'ah',
    lore: ['السعر: $4,500,000', 'البائع: xKareem_PvP', 'اضغط للشراء الفوري'],
    items: [{ slot: 0, item: 'paper', count: 1, customName: '1 الترا' }],
    verdict: 'scam_junk',
    verdictSummaryAr: 'تحذير احتيال! الشالكر يحتوي على خردة فقط: 1× ورقة',
    verdictSummaryEn: 'SCAM WARNING! Contains junk only: 1× Paper',
  },
  {
    id: 'steal-gems',
    label: '64× دايموند (أرخص من /shop)',
    seller: 'NaderStore',
    priceNum: 2_300_000,
    price: '2,300,000',
    baseMedian: 3_400_000,
    baseSamples: 19,
    baseDays: 5,
    dailyTrendPct: -9,
    shopBuy: 4_000_000,
    shopSell: 2_800_000,
    colorHex: '#3B82F6',
    colorName: 'أزرق',
    mode: 'ah',
    lore: ['السعر: $2,300,000', 'البائع: NaderStore'],
    items: [
      { slot: 0, item: 'diamond', count: 64 },
      { slot: 1, item: 'diamond', count: 64 },
      { slot: 2, item: 'beacon', count: 2 },
      { slot: 9, item: 'enchanted_book', count: 1 },
      { slot: 10, item: 'golden_apple', count: 32 },
    ],
    verdict: 'safe',
    verdictSummaryAr: 'المحتوى الفعلي: 5/27 خانة مملوءة',
    verdictSummaryEn: 'Contents: 5/27 slots used',
  },
  {
    id: 'overpriced-ultra',
    label: 'كيت نذرايت أصلي (أغلى من /shop)',
    seller: 'OmarCraft',
    priceNum: 9_400_000,
    price: '9,400,000',
    baseMedian: 7_100_000,
    baseSamples: 31,
    baseDays: 8,
    dailyTrendPct: 7,
    shopBuy: 7_500_000,
    shopSell: 4_200_000,
    colorHex: '#06B6D4',
    colorName: 'سماوي',
    mode: 'ah',
    lore: ['السعر: $9,400,000', 'البائع: OmarCraft', 'مفحوص ومضمون'],
    items: [
      { slot: 0, item: 'netherite_helmet', count: 1 },
      { slot: 1, item: 'netherite_chestplate', count: 1 },
      { slot: 2, item: 'netherite_leggings', count: 1 },
      { slot: 3, item: 'netherite_boots', count: 1 },
      { slot: 4, item: 'netherite_sword', count: 1 },
      { slot: 5, item: 'elytra', count: 1 },
      { slot: 9, item: 'totem', count: 1 },
      { slot: 10, item: 'totem', count: 1 },
      { slot: 11, item: 'golden_apple', count: 16 },
      { slot: 12, item: 'ender_pearl', count: 16 },
    ],
    verdict: 'safe',
    verdictSummaryAr: 'المحتوى الفعلي: 10/27 خانة مملوءة',
    verdictSummaryEn: 'Contents: 10/27 slots used',
  },
  {
    id: 'fake-empty',
    label: '1 الترا إيليترا نادر',
    seller: 'ShadowSale',
    priceNum: 6_000_000,
    price: '6,000,000',
    baseMedian: 6_200_000,
    baseSamples: 14,
    baseDays: 4,
    dailyTrendPct: 2,
    colorHex: '#EAB308',
    colorName: 'أصفر',
    mode: 'ah',
    lore: ['السعر: $6,000,000', 'البائع: ShadowSale', 'جاهز للتسليم'],
    items: [],
    verdict: 'scam_empty',
    verdictSummaryAr: 'تنبيه احتيال! الاسم مغري لكن الشالكر فارغ تماماً!',
    verdictSummaryEn: 'WARNING! Label claims value but shulker is EMPTY!',
  },
  {
    id: 'new-item',
    label: 'كيت نذرايت فل مطوّر',
    seller: 'FastTrade99',
    priceNum: 2_800_000,
    price: '2,800,000',
    baseMedian: 2_900_000,
    baseSamples: 2,
    baseDays: 1,
    dailyTrendPct: 0,
    colorHex: '#EF4444',
    colorName: 'أحمر',
    mode: 'ah',
    lore: ['السعر: $2,800,000', 'البائع: FastTrade99', 'آخر قطعة متوفرة'],
    items: [
      { slot: 0, item: 'dirt', count: 1 },
      { slot: 1, item: 'cobblestone', count: 2 },
      { slot: 2, item: 'stick', count: 1 },
    ],
    verdict: 'scam_junk',
    verdictSummaryAr: 'تحذير احتيال! الشالكر يحتوي على خردة فقط: 1× تراب، 2× حصى، 1× عصا',
    verdictSummaryEn: 'SCAM WARNING! Contains junk only: 1× Dirt, 2× Cobblestone, 1× Stick',
  },
  {
    id: 'world-pvp',
    label: 'شالكر القتال (باليد)',
    seller: 'حقيبتك',
    priceNum: 0,
    price: '',
    baseMedian: 0,
    baseSamples: 0,
    baseDays: 0,
    dailyTrendPct: 0,
    colorHex: '#10B981',
    colorName: 'أخضر زمردي',
    mode: 'world',
    lore: ['موجود في الشريط السريع (Hotbar)'],
    items: [
      { slot: 0, item: 'netherite_sword', count: 1 },
      { slot: 1, item: 'totem', count: 1 },
      { slot: 2, item: 'totem', count: 1 },
      { slot: 3, item: 'golden_apple', count: 24 },
      { slot: 4, item: 'ender_pearl', count: 16 },
      { slot: 9, item: 'elytra', count: 1 },
      { slot: 10, item: 'enchanted_book', count: 1 },
    ],
    verdict: 'normal',
    verdictSummaryAr: 'المحتوى الفعلي: 7/27 خانة مملوءة',
    verdictSummaryEn: 'Contents: 7/27 slots used',
  },
  {
    id: 'world-loot',
    label: 'شالكر الموارد',
    seller: 'حقيبتك',
    priceNum: 0,
    price: '',
    baseMedian: 0,
    baseSamples: 0,
    baseDays: 0,
    dailyTrendPct: 0,
    colorHex: '#F97316',
    colorName: 'برتقالي',
    mode: 'world',
    lore: ['موجود في الشريط السريع (Hotbar)'],
    items: [
      { slot: 0, item: 'diamond', count: 64 },
      { slot: 1, item: 'diamond', count: 32 },
      { slot: 2, item: 'beacon', count: 1 },
      { slot: 3, item: 'cobblestone', count: 64 },
    ],
    verdict: 'normal',
    verdictSummaryAr: 'المحتوى الفعلي: 4/27 خانة مملوءة',
    verdictSummaryEn: 'Contents: 4/27 slots used',
  },
];

function formatCompactPrice(val: number): string {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}K`;
  return `$${Math.round(val)}`;
}

interface AuctionSimulatorProps {
  config: ModConfig;
}

export const AuctionSimulator: React.FC<AuctionSimulatorProps> = ({ config }) => {
  const [mode, setMode] = useState<'ah' | 'world'>('ah');
  const [selectedId, setSelectedId] = useState<string>('steal-gems');
  const [extraDays, setExtraDays] = useState<number>(0);

  const visibleShulkers = useMemo(
    () => SIMULATED_SHULKERS.filter((item) => item.mode === mode),
    [mode]
  );

  const activeShulker = useMemo(() => {
    return visibleShulkers.find((s) => s.id === selectedId) ?? visibleShulkers[0];
  }, [visibleShulkers, selectedId]);

  const isScam = activeShulker.verdict === 'scam_junk' || activeShulker.verdict === 'scam_empty';
  const showDanger = isScam && config.enableScamAlerts;

  const slotMap = useMemo(() => {
    const map = new Map<number, ShulkerSlotItem>();
    for (const item of activeShulker.items) {
      map.set(item.slot, item);
    }
    return map;
  }, [activeShulker]);

  const totalSamples = activeShulker.baseSamples + extraDays * 6;
  const totalDays = activeShulker.baseDays + extraDays;
  const isLearning = totalSamples < config.minSamplesBeforeRating;
  const diffPct =
    activeShulker.baseMedian > 0
      ? Math.round(((activeShulker.priceNum / activeShulker.baseMedian) - 1) * 100)
      : 0;

  const rating = useMemo(() => {
    if (activeShulker.mode !== 'ah' || !config.enablePriceRadar || isScam) return null;
    if (activeShulker.shopSell && activeShulker.priceNum < activeShulker.shopSell) {
      const profit = activeShulker.shopSell - activeShulker.priceNum;
      return {
        label: config.useArabicAlerts
          ? `ربح مضمون من البيع للشوب! (+${formatCompactPrice(profit)})`
          : `GUARANTEED SHOP PROFIT! (+${formatCompactPrice(profit)})`,
        colorClass: 'text-emerald-300',
        bgClass: 'bg-emerald-500/15 border-emerald-500/40',
      };
    }
    if (activeShulker.shopBuy && activeShulker.priceNum > activeShulker.shopBuy) {
      return {
        label: config.useArabicAlerts
          ? `أغلى من الشوب! اشترِ من /shop بـ ${formatCompactPrice(activeShulker.shopBuy)}`
          : `WORSE THAN SHOP! Buy in /shop for ${formatCompactPrice(activeShulker.shopBuy)}`,
        colorClass: 'text-red-300',
        bgClass: 'bg-red-500/15 border-red-500/40',
      };
    }
    if (isLearning) {
      return {
        label: config.useArabicAlerts
          ? `جارٍ التعلّم (${totalSamples}/${config.minSamplesBeforeRating} عروض)`
          : `Learning (${totalSamples}/${config.minSamplesBeforeRating} seen)`,
        colorClass: 'text-cyan-300',
        bgClass: 'bg-cyan-500/10 border-cyan-500/30',
      };
    }
    if (diffPct <= -25) {
      return {
        label: config.useArabicAlerts
          ? `صفقة لقطة! (${diffPct}% · متوسط ${formatCompactPrice(activeShulker.baseMedian)})`
          : `STEAL DEAL! (${diffPct}% · avg ${formatCompactPrice(activeShulker.baseMedian)})`,
        colorClass: 'text-emerald-300',
        bgClass: 'bg-emerald-500/15 border-emerald-500/40',
      };
    }
    if (diffPct >= 20) {
      return {
        label: config.useArabicAlerts
          ? `أغلى من الطبيعي (+${diffPct}% · متوسط ${formatCompactPrice(activeShulker.baseMedian)})`
          : `Overpriced (+${diffPct}% · avg ${formatCompactPrice(activeShulker.baseMedian)})`,
        colorClass: 'text-amber-300',
        bgClass: 'bg-amber-500/15 border-amber-500/40',
      };
    }
    return {
      label: config.useArabicAlerts
        ? `سعر طبيعي (${diffPct >= 0 ? '+' : ''}${diffPct}% · متوسط ${formatCompactPrice(activeShulker.baseMedian)})`
        : `Fair Price (${diffPct >= 0 ? '+' : ''}${diffPct}% · avg ${formatCompactPrice(activeShulker.baseMedian)})`,
      colorClass: 'text-slate-200',
      bgClass: 'bg-slate-500/15 border-slate-500/30',
    };
  }, [activeShulker, config, diffPct, isLearning, isScam, totalSamples]);

  const borderColor = showDanger
    ? '#EF4444'
    : config.tintBorderByShulkerColor
      ? activeShulker.colorHex
      : '#64748B';

  const summaryLine = config.useArabicAlerts
    ? activeShulker.verdictSummaryAr
    : activeShulker.verdictSummaryEn;

  return (
    <section id="simulator" className="scroll-mt-24">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-amber-400 mb-1">تجربة تفاعلية مباشرة</p>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-100">
            كشف الشالكر + رادار تحليل الأسعار
          </h2>
          <p className="text-sm text-slate-400 mt-2 max-w-2xl">
            مرّر الماوس أو اضغط على أي عرض لمشاهدة المحتوى الحقيقي وتقييم السعر مقارنةً بوسيط السيرفر.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {mode === 'ah' && (
            <button
              type="button"
              onClick={() => setExtraDays((d) => d + 1)}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-[#283349] bg-[#121722] text-emerald-300 hover:bg-[#182235] transition-colors whitespace-nowrap flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              محاكاة يوم تصفح جديد (+{extraDays} يوم)
            </button>
          )}

          <div className="inline-flex items-center p-1 bg-[#121722] border border-[#232C3F] rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('ah');
                setSelectedId('steal-gems');
              }}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                mode === 'ah'
                  ? 'bg-[#222B3D] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              داخل المزاد (/ah)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('world');
                setSelectedId('world-pvp');
              }}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                mode === 'world'
                  ? 'bg-[#222B3D] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              خارج المزاد (باليد)
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left column */}
        <div className="lg:col-span-7 bg-[#111622] border border-[#212A3B] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#1E2636]">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                {mode === 'ah' ? (
                  <>
                    <Package className="w-4 h-4 text-amber-400" />
                    <span>قائمة المزاد — مسح سلبي أثناء التصفح</span>
                  </>
                ) : (
                  <>
                    <Hand className="w-4 h-4 text-emerald-400" />
                    <span>الشريط السريع خارج المزاد (بدون فتح)</span>
                  </>
                )}
              </div>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {mode === 'ah' ? 'MC 26.2 · /ah' : 'HUD · Main Hand'}
              </span>
            </div>

            <div className="space-y-2.5">
              {visibleShulkers.map((shulker) => {
                const selected = shulker.id === activeShulker.id;
                const rowScam = shulker.verdict === 'scam_junk' || shulker.verdict === 'scam_empty';
                const rowDiff =
                  shulker.baseMedian > 0
                    ? Math.round(((shulker.priceNum / shulker.baseMedian) - 1) * 100)
                    : 0;
                const rowSamples = shulker.baseSamples + extraDays * 6;
                return (
                  <button
                    key={shulker.id}
                    type="button"
                    onMouseEnter={() => setSelectedId(shulker.id)}
                    onClick={() => setSelectedId(shulker.id)}
                    className={`w-full text-right p-3 rounded-lg border transition-colors flex items-center justify-between gap-4 ${
                      selected
                        ? rowScam && config.enableScamAlerts
                          ? 'bg-[#261217] border-red-500/70'
                          : 'bg-[#192233] border-amber-400/60'
                        : 'bg-[#0E121B] border-[#1D2534] hover:border-[#32405A]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-md mc-slot flex items-center justify-center shrink-0">
                        <ShulkerIcon color={shulker.colorHex} size={30} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-100 truncate">
                          {shulker.label}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                          <span>{shulker.seller}</span>
                          <span aria-hidden="true">·</span>
                          <span>لون {shulker.colorName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums font-mono">{shulker.items.length}/27</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0 gap-1">
                      {shulker.price && (
                        <span className="text-xs font-mono tabular-nums text-amber-300 font-medium">
                          ${shulker.price}
                        </span>
                      )}
                      {rowScam && config.enableScamAlerts ? (
                        <span className="text-xs text-red-400 font-medium flex items-center gap-1 whitespace-nowrap">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          احتيال
                        </span>
                      ) : shulker.mode === 'ah' && config.enablePriceRadar && rowSamples < config.minSamplesBeforeRating ? (
                        <span className="text-xs text-cyan-300 whitespace-nowrap tabular-nums">
                          جارٍ التعلّم ({rowSamples}/{config.minSamplesBeforeRating})
                        </span>
                      ) : shulker.mode === 'ah' && config.enablePriceRadar && rowDiff <= -25 ? (
                        <span className="text-xs text-emerald-400 font-medium flex items-center gap-1 whitespace-nowrap">
                          <TrendingDown className="w-3.5 h-3.5" />
                          صفقة لقطة ({rowDiff}%)
                        </span>
                      ) : shulker.mode === 'ah' && config.enablePriceRadar && rowDiff >= 20 ? (
                        <span className="text-xs text-amber-400 font-medium flex items-center gap-1 whitespace-nowrap">
                          <TrendingUp className="w-3.5 h-3.5" />
                          مرتفع (+{rowDiff}%)
                        </span>
                      ) : shulker.verdict === 'safe' ? (
                        <span className="text-xs text-emerald-400 font-medium flex items-center gap-1 whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          محتوى حقيقي
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 whitespace-nowrap">معاينة فورية</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-xs text-slate-500 mt-4 pt-3 border-t border-[#1E2636]">
            {mode === 'ah'
              ? 'العروض الخادعة لا تُسجَّل أبداً في قاعدة الأسعار حتى لا تفسد متوسط السيرفر، وكل سيرفر له ملف أسعار مستقل.'
              : 'يعرض HeldShulkerHud لوحة المعاينة أسفل الشاشة بمجرد حمل الشالكر في يدك دون الحاجة لوضعه على الأرض.'}
          </p>
        </div>

        {/* Right column: Authentic Tooltip + Price Radar */}
        <div className="lg:col-span-5 bg-[#0E121B] border border-[#212A3B] rounded-xl p-5 flex flex-col justify-center">
          <div className="text-xs text-slate-400 mb-3 flex items-center justify-between">
            <span>{mode === 'ah' ? 'التولتيب الكامل داخل المزاد' : 'لوحة الـ HUD أثناء اللعب'}</span>
            <span className="font-mono text-slate-500">9×3 · Radar</span>
          </div>

          {mode === 'world' && !config.enableHeldHudPreview ? (
            <div className="rounded-lg border border-dashed border-[#2C374D] p-8 text-center text-sm text-slate-400">
              معاينة الشالكر الممسوك باليد متوقفة حالياً من الإعدادات بالأسفل.
            </div>
          ) : (
            <div
              className={`rounded-md p-4 ${showDanger ? 'mc-tooltip-danger' : 'mc-tooltip'}`}
              style={{
                boxShadow: showDanger
                  ? 'inset 0 0 0 2px #EF4444, 0 0 0 2px #1B0609, 0 18px 40px rgba(0,0,0,0.72)'
                  : `inset 0 0 0 2px ${borderColor}, 0 0 0 2px #100010, 0 18px 40px rgba(0,0,0,0.68)`,
              }}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0">
                  <div
                    className={`font-bold text-base truncate ${
                      showDanger ? 'text-red-300' : 'text-slate-50'
                    }`}
                  >
                    {activeShulker.label}
                  </div>
                  {!config.hideVanillaSummaryLines && (
                    <div className="mt-1 space-y-0.5 text-xs text-slate-400">
                      {activeShulker.lore.map((line) => (
                        <div key={line}>{line}</div>
                      ))}
                    </div>
                  )}
                </div>
                <ShulkerIcon color={activeShulker.colorHex} size={32} />
              </div>

              {showDanger && (
                <div className="my-2.5 px-2.5 py-1.5 rounded bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-semibold flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{summaryLine}</span>
                </div>
              )}

              {!showDanger && (activeShulker.items.length > 0 || config.showEmptyNotice) && (
                <div className="my-2 text-xs text-cyan-300 font-medium">{summaryLine}</div>
              )}

              {/* Price Radar Analysis */}
              {rating && (
                <div className={`my-2 px-2.5 py-2 rounded border text-xs ${rating.bgClass}`}>
                  <div className={`font-semibold ${rating.colorClass}`}>{rating.label}</div>
                  {(activeShulker.shopBuy || activeShulker.shopSell) && (
                    <div className="text-[11px] text-cyan-200/90 mt-1 tabular-nums">
                      {config.useArabicAlerts
                        ? `أسعار /shop المحفوظة: شراء ${activeShulker.shopBuy ? formatCompactPrice(activeShulker.shopBuy) : '—'} · بيع ${activeShulker.shopSell ? formatCompactPrice(activeShulker.shopSell) : '—'}`
                        : `Saved /shop: Buy ${activeShulker.shopBuy ? formatCompactPrice(activeShulker.shopBuy) : '—'} · Sell ${activeShulker.shopSell ? formatCompactPrice(activeShulker.shopSell) : '—'}`}
                    </div>
                  )}
                  {config.showDailyTrend && !isLearning && (
                    <div className="text-[11px] text-slate-300/90 mt-1 tabular-nums">
                      {config.useArabicAlerts
                        ? `تم تعلّم ${totalSamples} عرض خلال ${totalDays} يوم · اتجاه اليوم: ${activeShulker.dailyTrendPct > 0 ? '↑' : '↓'} ${activeShulker.dailyTrendPct > 0 ? '+' : ''}${activeShulker.dailyTrendPct}%`
                        : `Learned from ${totalSamples} listings over ${totalDays} day(s) · Daily trend: ${activeShulker.dailyTrendPct > 0 ? '↑' : '↓'} ${activeShulker.dailyTrendPct > 0 ? '+' : ''}${activeShulker.dailyTrendPct}%`}
                    </div>
                  )}
                </div>
              )}

              {/* 9x3 Grid */}
              {config.enableTooltipGrid ? (
                <div
                  className="mt-3 p-1.5 rounded bg-[#0A0B10]/90 border"
                  style={{
                    borderColor: showDanger ? 'rgba(239,68,68,0.6)' : `${borderColor}99`,
                  }}
                >
                  <div className="grid grid-cols-9 gap-1">
                    {Array.from({ length: 27 }).map((_, idx) => {
                      const entry = slotMap.get(idx);
                      return (
                        <div
                          key={idx}
                          title={
                            entry
                              ? `${entry.count}× ${entry.customName ?? ITEM_LABELS_AR[entry.item]}`
                              : 'خانة فارغة'
                          }
                          className="relative aspect-square rounded-[2px] mc-slot flex items-center justify-center"
                        >
                          {entry && (
                            <>
                              <ItemSprite id={entry.item} size={22} />
                              {entry.count > 1 && (
                                <span className="absolute bottom-0 right-0.5 text-[10px] leading-none font-mono font-bold text-white drop-shadow-[0_1px_1px_#000] tabular-nums">
                                  {entry.count}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="mt-3 p-4 rounded bg-[#0A0B10]/80 border border-[#273145] text-center text-xs text-slate-400">
                  تم إيقاف عرض شبكة الـ 9×3 من الإعدادات.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
