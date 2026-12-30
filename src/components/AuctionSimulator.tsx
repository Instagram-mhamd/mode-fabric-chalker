import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Hand,
  Layers,
  Package,
  Search,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { ITEM_LABELS_AR, ItemSprite, McItemId, ShulkerIcon } from './ItemSprite';
import { ModConfig } from '../data/modFiles';

interface ShulkerSlotItem {
  slot: number;
  item: McItemId;
  count: number;
  customName?: string;
  durabilityPct?: number;
  enchants?: string[];
}

interface SimulatedShulker {
  id: string;
  label: string;
  source: string;
  colorHex: string;
  colorName: string;
  mode: 'tooltip' | 'world';
  lore: string[];
  items: ShulkerSlotItem[];
  verdict: 'scam_junk' | 'scam_empty' | 'scam_broken' | 'safe' | 'normal';
  verdictSummaryAr: string;
  verdictSummaryEn: string;
}

const SIMULATED_SHULKERS: SimulatedShulker[] = [
  {
    id: 'fake-ultra',
    label: '1 الترا — عرض خاص',
    source: 'صندوق / مزاد',
    colorHex: '#A855F7',
    colorName: 'أرجواني',
    mode: 'tooltip',
    lore: ['اسم مضلّل شائع', 'مرّر الماوس للفحص قبل الفتح أو الشراء'],
    items: [{ slot: 0, item: 'paper', count: 1, customName: '1 الترا' }],
    verdict: 'scam_junk',
    verdictSummaryAr: 'تحذير احتيال! الشالكر يحتوي على خردة فقط: 1× ورقة',
    verdictSummaryEn: 'SCAM WARNING! Contains junk only: 1× Paper',
  },
  {
    id: 'broken-kit',
    label: 'كيت نذرايت فل مطوّر',
    source: 'صندوق / مزاد',
    colorHex: '#EF4444',
    colorName: 'أحمر',
    mode: 'tooltip',
    lore: ['يبدو مغرياً من الخارج'],
    items: [
      { slot: 0, item: 'netherite_sword', count: 1, durabilityPct: 9, enchants: ['Sharpness V', 'Unbreaking III'] },
      { slot: 1, item: 'netherite_chestplate', count: 1, durabilityPct: 14, enchants: ['Protection IV'] },
      { slot: 2, item: 'elytra', count: 1, durabilityPct: 7, enchants: ['Mending'] },
    ],
    verdict: 'scam_broken',
    verdictSummaryAr: 'تحذير متانة! يحتوي على 3 قطعة شبه مكسورة (≤20%)',
    verdictSummaryEn: 'DURABILITY SCAM! Contains 3 nearly broken item(s) (≤20%)',
  },
  {
    id: 'real-gems',
    label: 'شالكر موارد دايموند',
    source: 'الحقيبة',
    colorHex: '#3B82F6',
    colorName: 'أزرق',
    mode: 'tooltip',
    lore: ['محتوى حقيقي ومُفحوص'],
    items: [
      { slot: 0, item: 'diamond', count: 64 },
      { slot: 1, item: 'diamond', count: 64 },
      { slot: 2, item: 'beacon', count: 2 },
      { slot: 9, item: 'enchanted_book', count: 1, enchants: ['Mending', 'Unbreaking III'] },
      { slot: 10, item: 'golden_apple', count: 32 },
    ],
    verdict: 'safe',
    verdictSummaryAr: 'المحتوى الفعلي: 5/27 خانة مملوءة',
    verdictSummaryEn: 'Contents: 5/27 slots used',
  },
  {
    id: 'netherite-kit',
    label: 'كيت نذرايت أصلي',
    source: 'الحقيبة',
    colorHex: '#06B6D4',
    colorName: 'سماوي',
    mode: 'tooltip',
    lore: ['طقم كامل سليم ومطوّر'],
    items: [
      { slot: 0, item: 'netherite_helmet', count: 1, durabilityPct: 95, enchants: ['Protection IV', 'Mending'] },
      { slot: 1, item: 'netherite_chestplate', count: 1, durabilityPct: 92, enchants: ['Protection IV'] },
      { slot: 2, item: 'netherite_leggings', count: 1, durabilityPct: 96 },
      { slot: 3, item: 'netherite_boots', count: 1, durabilityPct: 89 },
      { slot: 4, item: 'netherite_sword', count: 1, durabilityPct: 94, enchants: ['Sharpness V'] },
      { slot: 5, item: 'elytra', count: 1, durabilityPct: 88, enchants: ['Mending'] },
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
    id: 'extra-diamonds',
    label: 'مخزون دايموند احتياطي',
    source: 'الحقيبة',
    colorHex: '#EAB308',
    colorName: 'أصفر',
    mode: 'tooltip',
    lore: ['شالكر إضافي لتجميع الموارد'],
    items: [
      { slot: 0, item: 'diamond', count: 64 },
      { slot: 1, item: 'diamond', count: 64 },
      { slot: 2, item: 'diamond', count: 48 },
    ],
    verdict: 'safe',
    verdictSummaryAr: 'المحتوى الفعلي: 3/27 خانة مملوءة',
    verdictSummaryEn: 'Contents: 3/27 slots used',
  },
  {
    id: 'world-pvp',
    label: 'شالكر القتال (باليد)',
    source: 'حقيبتك',
    colorHex: '#10B981',
    colorName: 'أخضر زمردي',
    mode: 'world',
    lore: ['موجود في الشريط السريع (Hotbar)'],
    items: [
      { slot: 0, item: 'netherite_sword', count: 1, durabilityPct: 90, enchants: ['Sharpness V'] },
      { slot: 1, item: 'totem', count: 1 },
      { slot: 2, item: 'totem', count: 1 },
      { slot: 3, item: 'golden_apple', count: 24 },
      { slot: 4, item: 'ender_pearl', count: 16 },
      { slot: 9, item: 'elytra', count: 1, durabilityPct: 84, enchants: ['Mending'] },
      { slot: 10, item: 'enchanted_book', count: 1, enchants: ['Fortune III'] },
    ],
    verdict: 'normal',
    verdictSummaryAr: 'المحتوى الفعلي: 7/27 خانة مملوءة',
    verdictSummaryEn: 'Contents: 7/27 slots used',
  },
  {
    id: 'world-loot',
    label: 'شالكر الموارد',
    source: 'حقيبتك',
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

function getTopItem(shulker: SimulatedShulker): McItemId | null {
  if (shulker.items.length === 0) return null;
  const counts = new Map<McItemId, number>();
  for (const entry of shulker.items) {
    counts.set(entry.item, (counts.get(entry.item) ?? 0) + entry.count);
  }
  let best: McItemId | null = null;
  let bestVal = 0;
  for (const [item, count] of counts.entries()) {
    if (count > bestVal) {
      bestVal = count;
      best = item;
    }
  }
  return best;
}

function getEnchantHighlights(shulker: SimulatedShulker): string[] {
  const seen = new Set<string>();
  for (const entry of shulker.items) {
    if (!entry.enchants) continue;
    for (const e of entry.enchants) {
      seen.add(e);
      if (seen.size >= 4) return Array.from(seen);
    }
  }
  return Array.from(seen);
}

function getLowDurabilityCount(shulker: SimulatedShulker): number {
  return shulker.items.filter((i) => i.durabilityPct !== undefined && i.durabilityPct <= 20).length;
}

function matchesFinder(shulker: SimulatedShulker, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (shulker.label.toLowerCase().includes(q)) return true;
  return shulker.items.some((entry) => {
    if (ITEM_LABELS_AR[entry.item].toLowerCase().includes(q)) return true;
    if (entry.item.replace('_', ' ').toLowerCase().includes(q)) return true;
    if (entry.customName?.toLowerCase().includes(q)) return true;
    if (entry.enchants?.some((e) => e.toLowerCase().includes(q))) return true;
    return false;
  });
}

interface AuctionSimulatorProps {
  config: ModConfig;
}

export const AuctionSimulator: React.FC<AuctionSimulatorProps> = ({ config }) => {
  const [mode, setMode] = useState<'tooltip' | 'world'>('tooltip');
  const [selectedId, setSelectedId] = useState<string>('broken-kit');
  const [finderQuery, setFinderQuery] = useState<string>('');

  const visibleShulkers = useMemo(
    () => SIMULATED_SHULKERS.filter((item) => item.mode === mode),
    [mode]
  );

  const activeShulker = useMemo(() => {
    return visibleShulkers.find((s) => s.id === selectedId) ?? visibleShulkers[0];
  }, [visibleShulkers, selectedId]);

  const isScam =
    activeShulker.verdict === 'scam_junk' ||
    activeShulker.verdict === 'scam_empty' ||
    activeShulker.verdict === 'scam_broken';
  const showDanger = isScam && config.enableScamAlerts;

  const slotMap = useMemo(() => {
    const map = new Map<number, ShulkerSlotItem>();
    for (const item of activeShulker.items) {
      map.set(item.slot, item);
    }
    return map;
  }, [activeShulker]);

  const activeTopItem = useMemo(() => getTopItem(activeShulker), [activeShulker]);
  const activeEnchants = useMemo(() => getEnchantHighlights(activeShulker), [activeShulker]);
  const activeLowDur = useMemo(() => getLowDurabilityCount(activeShulker), [activeShulker]);

  const inventoryTotal = useMemo(() => {
    if (!activeTopItem) return 0;
    let total = 0;
    for (const shulker of SIMULATED_SHULKERS) {
      for (const entry of shulker.items) {
        if (entry.item === activeTopItem) total += entry.count;
      }
    }
    return total;
  }, [activeTopItem]);

  const borderColor = showDanger
    ? '#EF4444'
    : config.tintBorderByShulkerColor
      ? activeShulker.colorHex
      : '#64748B';

  const summaryLine = config.useArabicAlerts
    ? activeShulker.verdictSummaryAr
    : activeShulker.verdictSummaryEn;

  const filtering = mode === 'tooltip' && config.enableShulkerFinder && finderQuery.trim().length > 0;

  return (
    <section id="simulator" className="scroll-mt-24">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-amber-400 mb-1">تجربة تفاعلية مباشرة</p>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-100">
            معاينة الشالكر + البحث الضوئي وفاحص التطويرات
          </h2>
          <p className="text-sm text-slate-400 mt-2 max-w-2xl">
            ابحث داخل الشالكرات (مثل <span className="font-mono text-slate-200">diamond</span> أو{' '}
            <span className="font-mono text-slate-200">Mending</span> أو <span className="text-slate-200">توتم</span>) ولاحظ الأيقونات الذكية، فحص المتانة، وعدّاد الموارد الكلي.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-[#121722] border border-[#232C3F] rounded-lg shrink-0 gap-1">
          <button
            type="button"
            onClick={() => {
              setMode('tooltip');
              setSelectedId('broken-kit');
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              mode === 'tooltip'
                ? 'bg-[#222B3D] text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            عند التمرير والبحث
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('world');
              setSelectedId('world-pvp');
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              mode === 'world'
                ? 'bg-[#222B3D] text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Hand className="w-3.5 h-3.5" />
            باليد (HUD)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-[#111622] border border-[#212A3B] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#1E2636]">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                {mode === 'tooltip' ? (
                  <>
                    <Package className="w-4 h-4 text-amber-400" />
                    <span>الحقيبة / الصندوق — شارات ذكية وبحث فوري</span>
                  </>
                ) : (
                  <>
                    <Hand className="w-4 h-4 text-emerald-400" />
                    <span>الشريط السريع باليد (بدون وضع أو فتح)</span>
                  </>
                )}
              </div>

              {mode === 'tooltip' && config.enableShulkerFinder && (
                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={finderQuery}
                    onChange={(e) => setFinderQuery(e.target.value)}
                    placeholder="ابحث داخل الشالكرات..."
                    className="w-full bg-[#0B0E14] border border-[#242E42] rounded-md pr-9 pl-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              {visibleShulkers.map((shulker) => {
                const selected = shulker.id === activeShulker.id;
                const rowScam =
                  shulker.verdict === 'scam_junk' ||
                  shulker.verdict === 'scam_empty' ||
                  shulker.verdict === 'scam_broken';
                const topItem = getTopItem(shulker);
                const isMatch = filtering ? matchesFinder(shulker, finderQuery) : true;

                return (
                  <button
                    key={shulker.id}
                    type="button"
                    onMouseEnter={() => setSelectedId(shulker.id)}
                    onClick={() => setSelectedId(shulker.id)}
                    className={`w-full text-right p-3 rounded-lg border transition-all flex items-center justify-between gap-4 ${
                      !isMatch
                        ? 'opacity-30 bg-[#0B0E14] border-[#1A2130]'
                        : filtering
                          ? 'bg-[#1D1B10] border-amber-400 shadow-[0_0_0_1px_rgba(250,204,21,0.35)]'
                          : selected
                            ? rowScam && config.enableScamAlerts
                              ? 'bg-[#261217] border-red-500/70'
                              : 'bg-[#192233] border-amber-400/60'
                            : 'bg-[#0E121B] border-[#1D2534] hover:border-[#32405A]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-11 h-11 rounded-md mc-slot flex items-center justify-center shrink-0">
                        <ShulkerIcon color={shulker.colorHex} size={30} />
                        {config.enableSlotBadges && (
                          rowScam && config.enableScamAlerts ? (
                            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-sm bg-red-600 text-white text-[10px] font-bold flex items-center justify-center shadow">
                              !
                            </span>
                          ) : (
                            <>
                              {topItem && (
                                <span className="absolute bottom-0 left-0 bg-[#0B0E14]/90 rounded-[2px] p-0.5">
                                  <ItemSprite id={topItem} size={12} />
                                </span>
                              )}
                              {shulker.items.length > 0 && (
                                <span className="absolute top-0 right-0.5 text-[9px] font-mono font-bold text-amber-300 drop-shadow-[0_1px_1px_#000] tabular-nums">
                                  {shulker.items.length}
                                </span>
                              )}
                            </>
                          )
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-100 truncate">
                          {shulker.label}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                          <span>{shulker.source}</span>
                          <span aria-hidden="true">·</span>
                          <span>لون {shulker.colorName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums font-mono">{shulker.items.length}/27</span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {rowScam && config.enableScamAlerts ? (
                        <span className="text-xs text-red-400 font-medium flex items-center gap-1 whitespace-nowrap">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {shulker.verdict === 'scam_broken' ? 'شبه مكسور' : 'احتيال'}
                        </span>
                      ) : shulker.verdict === 'safe' ? (
                        <span className="text-xs text-emerald-400 font-medium flex items-center gap-1 whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          سليم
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
            {mode === 'tooltip'
              ? 'الأيقونات الذكية فوق كل شالكر تظهر أهم غرض بداخله وعدد الخانات، بينما يبرز البحث الضوئي الشالكرات المطابقة باللون الذهبي.'
              : 'يعرض HeldShulkerHud لوحة المعاينة أسفل الشاشة بمجرد حمل الشالكر في يدك دون الحاجة لوضعه على الأرض.'}
          </p>
        </div>

        <div className="lg:col-span-5 bg-[#0E121B] border border-[#212A3B] rounded-xl p-5 flex flex-col justify-center">
          <div className="text-xs text-slate-400 mb-3 flex items-center justify-between">
            <span>{mode === 'tooltip' ? 'التولتيب الكامل للشالكر' : 'لوحة الـ HUD أثناء اللعب'}</span>
            <span className="font-mono text-slate-500">9×3 · v2.3</span>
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
                <div className="my-2 px-2.5 py-1.5 rounded bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-semibold flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{summaryLine}</span>
                </div>
              )}

              {config.enableGearInspector && activeLowDur > 0 && activeShulker.verdict !== 'scam_broken' && (
                <div className="my-1.5 text-xs text-amber-300 font-medium">
                  {config.useArabicAlerts
                    ? `تنبيه: ${activeLowDur} قطعة متانتها منخفضة (≤20%)`
                    : `Note: ${activeLowDur} item(s) have low durability (≤20%)`}
                </div>
              )}

              {config.enableGearInspector && activeEnchants.length > 0 && (
                <div className="my-1.5 text-xs text-purple-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0 text-purple-400" />
                  <span>
                    {(config.useArabicAlerts ? 'التطويرات: ' : 'Enchants: ') + activeEnchants.join(' · ')}
                  </span>
                </div>
              )}

              {!showDanger && (activeShulker.items.length > 0 || config.showEmptyNotice) && (
                <div className="my-1.5 text-xs text-cyan-300 font-medium">{summaryLine}</div>
              )}

              {config.enableItemCounter && activeTopItem && inventoryTotal > 0 && (
                <div className="my-1.5 text-xs text-emerald-300 flex items-center gap-1.5 tabular-nums">
                  <Layers className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                  <span>
                    {config.useArabicAlerts
                      ? `إجمالي في الحقيبة والشالكرات: ${inventoryTotal}× ${ITEM_LABELS_AR[activeTopItem]}`
                      : `Total in inventory + shulkers: ${inventoryTotal}× ${activeTopItem}`}
                  </span>
                </div>
              )}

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
                      const lowDur = entry?.durabilityPct !== undefined && entry.durabilityPct <= 20;
                      return (
                        <div
                          key={idx}
                          title={
                            entry
                              ? `${entry.count}× ${entry.customName ?? ITEM_LABELS_AR[entry.item]}${
                                  entry.durabilityPct !== undefined ? ` (${entry.durabilityPct}%)` : ''
                                }`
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
                              {entry.durabilityPct !== undefined && (
                                <span className="absolute bottom-0.5 left-0.5 right-0.5 h-[2px] bg-black/80 rounded-full overflow-hidden">
                                  <span
                                    className={`block h-full ${lowDur ? 'bg-red-500' : 'bg-emerald-400'}`}
                                    style={{ width: `${entry.durabilityPct}%` }}
                                  />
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

          <div className="mt-4 px-3.5 py-2.5 rounded-lg border border-[#1E2636] bg-[#111622]/70 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-400">مُصلِح الكتابة العربية (ArabicTextFixer):</span>
            {config.enableArabicTextFix ? (
              <div className="flex items-center gap-2">
                <span dir="ltr" className="text-slate-500 line-through font-mono">
                  ا ر ت ل ا 1
                </span>
                <span className="text-slate-500" aria-hidden="true">→</span>
                <span className="text-emerald-300 font-semibold">1 الترا</span>
              </div>
            ) : (
              <span className="text-amber-300/90">متوقف (قد تظهر العربية مقلوبة باللغة الإنجليزية)</span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
