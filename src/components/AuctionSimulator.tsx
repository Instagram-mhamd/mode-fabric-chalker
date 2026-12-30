import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, Hand, Package, ShieldAlert } from 'lucide-react';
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
  price: string;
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
    price: '4,500,000',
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
    id: 'fake-kit',
    label: 'كيت نذرايت فل مطوّر',
    seller: 'FastTrade99',
    price: '2,800,000',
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
    id: 'fake-empty',
    label: '1 الترا إيليترا نادر',
    seller: 'ShadowSale',
    price: '6,000,000',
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
    id: 'real-ultra',
    label: 'كيت نذرايت أصلي مع إيليترا',
    seller: 'OmarCraft',
    price: '7,200,000',
    colorHex: '#06B6D4',
    colorName: 'سماوي',
    mode: 'ah',
    lore: ['السعر: $7,200,000', 'البائع: OmarCraft', 'مفحوص ومضمون'],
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
    id: 'real-gems',
    label: 'صندوق دايموند وبيكون',
    seller: 'NaderStore',
    price: '3,100,000',
    colorHex: '#3B82F6',
    colorName: 'أزرق',
    mode: 'ah',
    lore: ['السعر: $3,100,000', 'البائع: NaderStore'],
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
    id: 'world-pvp',
    label: 'شالكر القتال (باليد)',
    seller: 'حقيبتك',
    price: '',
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
    price: '',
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
  {
    id: 'world-empty',
    label: 'شالكر فارغ للتخزين',
    seller: 'حقيبتك',
    price: '',
    colorHex: '#94A3B8',
    colorName: 'رمادي',
    mode: 'world',
    lore: ['موجود في الشريط السريع (Hotbar)'],
    items: [],
    verdict: 'normal',
    verdictSummaryAr: 'شالكر فارغ (0/27)',
    verdictSummaryEn: 'Empty shulker box (0/27)',
  },
];

interface AuctionSimulatorProps {
  config: ModConfig;
}

export const AuctionSimulator: React.FC<AuctionSimulatorProps> = ({ config }) => {
  const [mode, setMode] = useState<'ah' | 'world'>('ah');
  const [selectedId, setSelectedId] = useState<string>('fake-ultra');

  const visibleShulkers = useMemo(
    () => SIMULATED_SHULKERS.filter((item) => item.mode === mode),
    [mode]
  );

  const activeShulker = useMemo(() => {
    const found = visibleShulkers.find((s) => s.id === selectedId);
    return found ?? visibleShulkers[0];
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
            معاينة عمل المود داخل المزاد وخارجه
          </h2>
          <p className="text-sm text-slate-400 mt-2 max-w-2xl">
            مرّر الماوس أو اضغط على أي شالكر لرؤية كيف يكشف المود محتواه الحقيقي فوراً ويحذّرك من خدعة الورقة الفارغة.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-[#121722] border border-[#232C3F] rounded-lg self-start shrink-0">
          <button
            type="button"
            onClick={() => {
              setMode('ah');
              setSelectedId('fake-ultra');
            }}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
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
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left column: Simulated Minecraft container or hotbar */}
        <div className="lg:col-span-7 bg-[#111622] border border-[#212A3B] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#1E2636]">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                {mode === 'ah' ? (
                  <>
                    <Package className="w-4 h-4 text-amber-400" />
                    <span>قائمة المزاد — صفحة 1 من 4</span>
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
                          <span className="tabular-nums font-mono">
                            {shulker.items.length}/27
                          </span>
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
                      ) : shulker.verdict === 'safe' ? (
                        <span className="text-xs text-emerald-400 font-medium flex items-center gap-1 whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          محتوى حقيقي
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 whitespace-nowrap">
                          معاينة فورية
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-xs text-slate-500 mt-4 pt-3 border-t border-[#1E2636]">
            {mode === 'ah'
              ? 'يعتمد المود على قراءة مكوّن DataComponents.CONTAINER مباشرة عند تمرير الماوس على العنصر.'
              : 'يعرض HeldShulkerHud لوحة المعاينة أسفل الشاشة بمجرد حمل الشالكر في يدك دون الحاجة لوضعه على الأرض.'}
          </p>
        </div>

        {/* Right column: Authentic Minecraft 26.2 Tooltip + 9x3 Grid */}
        <div className="lg:col-span-5 bg-[#0E121B] border border-[#212A3B] rounded-xl p-5 flex flex-col justify-center">
          <div className="text-xs text-slate-400 mb-3 flex items-center justify-between">
            <span>
              {mode === 'ah' ? 'شكل التولتيب داخل المزاد' : 'شكل لوحة الـ HUD أثناء اللعب'}
            </span>
            <span className="font-mono text-slate-500">9×3 Grid</span>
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
              {/* Item Title */}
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

              {/* Scam Alert Line */}
              {showDanger && (
                <div className="my-2.5 px-2.5 py-1.5 rounded bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-semibold flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{summaryLine}</span>
                </div>
              )}

              {/* Content Summary Line */}
              {!showDanger && (activeShulker.items.length > 0 || config.showEmptyNotice) && (
                <div className="my-2 text-xs text-cyan-300 font-medium">
                  {summaryLine}
                </div>
              )}

              {/* 9x3 Visual Grid */}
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

              {/* Scam details callout for paper trick */}
              {activeShulker.verdict === 'scam_junk' && activeShulker.items[0]?.customName && (
                <div className="mt-3 pt-2.5 border-t border-white/10 text-xs text-slate-300">
                  اللاعب سمّى الورقة بالداخل باسم{' '}
                  <span className="text-amber-300 font-semibold">
                    &quot;{activeShulker.items[0].customName}&quot;
                  </span>{' '}
                  لخداعك، لكن المود كشف نوعها الحقيقي فوراً ({ITEM_LABELS_AR[activeShulker.items[0].item]}).
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
