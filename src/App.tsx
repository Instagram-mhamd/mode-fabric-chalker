import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Shield } from 'lucide-react';
import { AuctionSimulator } from './components/AuctionSimulator';
import { FileExplorer } from './components/FileExplorer';
import {
  BUILD_WORKFLOW_YAML,
  DEFAULT_MOD_CONFIG,
  ModConfig,
  downloadModZip,
  getModProjectFiles,
} from './data/modFiles';

interface ConfigToggle {
  key: keyof ModConfig;
  title: string;
  description: string;
}

const CONFIG_TOGGLES: ConfigToggle[] = [
  {
    key: 'enableTooltipGrid',
    title: 'شبكة المعاينة 9×3 عند التمرير',
    description: 'تعرض جميع الخانات الـ 27 بصرياً داخل تولتيب أي شالكر في الحقيبة أو الصناديق أو المزاد.',
  },
  {
    key: 'enableScamAlerts',
    title: 'تنبيهات كشف الغش للشالكر',
    description: 'تفحص اسم الشالكر وتُبرز تحذيراً أحمر إذا كان بداخله ورقة أو خردة أو كان فارغاً.',
  },
  {
    key: 'enableHeldHudPreview',
    title: 'معاينة الشالكر الممسوك باليد',
    description: 'لوحة مصغّرة تظهر تلقائياً عند حمل الشالكر دون الحاجة لوضعه أو فتحه.',
  },
  {
    key: 'enableShulkerFinder',
    title: 'البحث الضوئي داخل الشالكرات',
    description: 'شريط بحث أعلى الحقيبة والصناديق يبهّت الباقي ويضيء الشالكر المطابق بإطار ذهبي.',
  },
  {
    key: 'enableGearInspector',
    title: 'فاحص التطويرات وحالة المتانة',
    description: 'يعرض التطويرات داخل الشالكر وينبّهك فوراً إذا احتوى أدوات أو دروع شبه مكسورة (≤20%).',
  },
  {
    key: 'enableItemCounter',
    title: 'حساب المجموع التلقائي للموارد',
    description: 'يجمع تلقائياً كمية الغرض في حقيبتك + داخل جميع الشالكرات التي تحملها.',
  },
  {
    key: 'enableSlotBadges',
    title: 'أيقونة الشالكر الذكية على الـ Slot',
    description: 'تظهر فوق الشالكر أيقونة مصغّرة لأهم غرض وعدد الخانات (أو علامة ! حمراء للغش).',
  },
  {
    key: 'tintBorderByShulkerColor',
    title: 'تلوين إطار المعاينة بلون الشالكر',
    description: 'تطابق لون حواف الشبكة مع لون الشالكر بوكس لتسهيل التمييز البصري.',
  },
  {
    key: 'showEmptyNotice',
    title: 'إظهار تنبيه الشالكر الفارغ',
    description: 'يكتب بوضوح إذا كان الشالكر فارغاً (0/27) أو إذا لم يُرسل السيرفر بياناته.',
  },
  {
    key: 'hideVanillaSummaryLines',
    title: 'إخفاء أسطر المحتوى النصية الافتراضية',
    description: 'يمنع تكرار الأسماء النصية فوق شبكة الـ 9×3 لجعل التولتيب أقصر وأوضح.',
  },
  {
    key: 'enableArabicTextFix',
    title: 'مُصلِح الكتابة العربية (RTL وتوصيل الحروف)',
    description: 'يصلح الحروف العربية المقطّعة والمقلوبة في التولتيب والـ HUD ورسائل السيرفر عند اللعب بالإنجليزية.',
  },
  {
    key: 'useArabicAlerts',
    title: 'لغة التحذيرات والواجهة: العربية',
    description: 'عند الإيقاف تتحول رسائل التحذير وتنبيهات المود وشريط البحث إلى الإنجليزية.',
  },
];

const GITHUB_STEPS = [
  {
    step: '01',
    title: 'حمّل المشروع وفك الضغط',
    detail: 'اضغط "تحميل المشروع (ZIP)" — الملفات الآن موجودة مباشرةً في جذر الأرشيف بدون مجلد إضافي يعيق GitHub.',
  },
  {
    step: '02',
    title: 'ارفع المحتويات في جذر المستودع',
    detail: 'ارفع جميع الملفات (build.gradle و settings.gradle ومجلد src ومجلد .github) مباشرةً إلى الصفحة الرئيسية للمستودع.',
  },
  {
    step: '03',
    title: 'إذا لم يظهر مجلد .github',
    detail: 'المتصفح أحياناً يتجاهل المجلدات المخفية: اضغط في GitHub على Add file ثم Create new file واكتب .github/workflows/build.yml والصق الكود بالأسفل.',
  },
  {
    step: '04',
    title: 'نزّل ملف الـ JAR من Actions',
    detail: 'افتح تبويب Actions وبعد اكتمال البناء حمّل shulker-guard-26.2-fabric من Artifacts وضعه في .minecraft/mods.',
  },
];

export default function App() {
  const [config, setConfig] = useState<ModConfig>(DEFAULT_MOD_CONFIG);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [downloadedOnce, setDownloadedOnce] = useState<boolean>(false);
  const [copiedWorkflow, setCopiedWorkflow] = useState<boolean>(false);

  const files = useMemo(() => getModProjectFiles(config), [config]);

  const handleCopyWorkflow = async () => {
    try {
      await navigator.clipboard.writeText(BUILD_WORKFLOW_YAML);
      setCopiedWorkflow(true);
      window.setTimeout(() => setCopiedWorkflow(false), 2000);
    } catch {
      setCopiedWorkflow(false);
    }
  };

  const toggleOption = (key: keyof ModConfig) => {
    setConfig((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDownloadZip = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadModZip(config);
      setDownloadedOnce(true);
      window.setTimeout(() => setDownloadedOnce(false), 3000);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#F1F5F9]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#0B0E14]/92 backdrop-blur-md border-b border-[#1D2535]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <Shield className="w-5 h-5 text-amber-400" />
            Shulker Guard
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <a
              href="#simulator"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              المعاينة
            </a>
            <a
              href="#settings"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              الإعدادات
            </a>
            <a
              href="#files"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              الملفات
            </a>
            <a
              href="#github"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              البناء
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={downloading}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 disabled:opacity-60"
            >
              {downloadedOnce ? (
                <>
                  <Check className="w-4 h-4" />
                  تم التحميل
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  {downloading ? 'جارٍ التجهيز...' : 'تحميل المشروع (ZIP)'}
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="max-w-6xl mx-auto px-6 py-12 md:py-16 space-y-20">
        {/* Focused Hero */}
        <section className="max-w-3xl">
          <div className="text-xs text-slate-400 mb-4 flex flex-wrap items-center gap-2 font-mono">
            <span>Minecraft 26.2</span>
            <span aria-hidden="true">·</span>
            <span>Fabric Loader 0.19.3</span>
            <span aria-hidden="true">·</span>
            <span>Fabric API 0.152.2+26.2</span>
            <span aria-hidden="true">·</span>
            <span>Java 25</span>
          </div>

          <h1
            className="text-3xl md:text-5xl font-bold tracking-tight text-slate-50 leading-tight"
            style={{ textWrap: 'balance' }}
          >
            اكشف محتوى الشالكر بوكس قبل فتحه أو شرائه
          </h1>

          <p className="text-base text-slate-400 mt-5 leading-7 max-w-2xl">
            إصدار <span className="font-mono text-slate-200">2.3.0</span> لماينكرافت 26.2 يجمع معاينة 9×3 وكشف الغش والقطع المكسورة، البحث الضوئي داخل الشالكرات، فحص التطويرات، عدّاد الموارد، الأيقونات الذكية، ومُصلِح الكتابة العربية (RTL وتوصيل الحروف).
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={downloading}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              {downloading ? 'جارٍ ضغط الملفات...' : 'تحميل ملفات المود (ZIP)'}
            </button>
            <a
              href="#files"
              className="px-5 py-2.5 text-sm font-medium rounded-lg border border-[#283349] text-slate-200 hover:bg-[#141A27] transition-colors whitespace-nowrap"
            >
              تصفّح الملفات ({files.length})
            </a>
          </div>
        </section>

        {/* Interactive Simulator */}
        <AuctionSimulator config={config} />

        {/* Configurator */}
        <section id="settings" className="scroll-mt-24">
          <div className="mb-6">
            <p className="text-xs font-medium text-emerald-400 mb-1">تخصيص قبل التحميل</p>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-100">
              إعدادات المود الافتراضية
            </h2>
            <p className="text-sm text-slate-400 mt-2 max-w-2xl">
              أي تعديل هنا يُطبّق فوراً على المعاينة بالأعلى ويُحفظ تلقائياً داخل ملف الإعدادات في حزمة المشروع التي ستقوم بتحميلها.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {CONFIG_TOGGLES.map((item) => {
              const enabled = config[item.key];
              if (typeof enabled !== 'boolean') return null;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleOption(item.key)}
                  className="text-right p-4 rounded-xl border border-[#212A3B] bg-[#111622] hover:border-[#32405A] transition-colors flex items-start justify-between gap-4"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-100">{item.title}</div>
                    <div className="text-xs text-slate-400 mt-1 leading-5">{item.description}</div>
                  </div>
                  <span
                    className={`mt-1 w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                      enabled ? 'bg-amber-500 justify-start' : 'bg-[#232C3F] justify-end'
                    }`}
                    aria-hidden="true"
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Full Code & File Tree Explorer */}
        <FileExplorer files={files} />

        {/* GitHub Actions Build Steps */}
        <section id="github" className="scroll-mt-24">
          <div className="mb-6">
            <p className="text-xs font-medium text-amber-400 mb-1">خطوات التشغيل</p>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-100">
              كيف ترفعه على GitHub وتبني ملف الـ JAR؟
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {GITHUB_STEPS.map((item) => (
              <div
                key={item.step}
                className="p-5 rounded-xl border border-[#212A3B] bg-[#111622]"
              >
                <div className="font-mono text-xs text-amber-400 font-semibold tabular-nums mb-3">
                  {item.step}.
                </div>
                <h3 className="text-sm font-bold text-slate-100 mb-2">{item.title}</h3>
                <p className="text-xs text-slate-400 leading-6">{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 p-4 rounded-xl border border-[#232C3F] bg-[#0E121B]">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="text-xs font-semibold text-slate-200">
                  الشكل الصحيح للمستودع على GitHub
                </div>
                <button
                  type="button"
                  onClick={handleCopyWorkflow}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#2D3952] text-slate-200 hover:bg-[#192234] transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  {copiedWorkflow ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      تم نسخ build.yml
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      نسخ build.yml يدوياً
                    </>
                  )}
                </button>
              </div>
              <pre
                dir="ltr"
                className="font-mono text-xs leading-6 text-slate-300 bg-[#0A0D13] border border-[#1E2636] rounded-lg p-3 overflow-x-auto"
              >{`your-repo/
├── .github/workflows/build.yml  <-- يجب أن يكون هنا بالضبط
├── build.gradle
├── gradle.properties
├── settings.gradle
└── src/`}</pre>
            </div>

            <div className="lg:col-span-6 p-4 rounded-xl border border-[#232C3F] bg-[#0E121B] text-xs text-slate-400 leading-6 space-y-2 flex flex-col justify-center">
              <p>
                <strong className="text-slate-200">لماذا لم يتعرف GitHub على ملف البناء؟</strong>{' '}
                GitHub Actions يبحث حصراً عن <span className="font-mono text-slate-200">.github/workflows/build.yml</span> في الصفحة الرئيسية للمستودع. إذا رُفع داخل مجلد فرعي أو تجاهله المتصفح لأنه مخفي، فلن يظهر في Actions.
              </p>
              <p>
                <strong className="text-slate-200">الحل السريع (ثانيتان):</strong>{' '}
                اضغط زر <span className="text-slate-200 font-medium">&quot;نسخ build.yml يدوياً&quot;</span> بجانبك، ثم في GitHub اختر <span className="font-mono text-slate-200">Add file → Create new file</span> واكتب الاسم <span className="font-mono text-amber-300">.github/workflows/build.yml</span> والصق الكود واحفظه. الملف الجديد يكتشف مكان <span className="font-mono text-slate-200">build.gradle</span> تلقائياً حتى لو كان داخل مجلد فرعي!
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#1D2535] mt-16">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>Shulker Guard · مشروع مود Fabric مفتوح المصدر لإصدار Minecraft 26.2</div>
          <button
            type="button"
            onClick={handleDownloadZip}
            className="text-slate-300 hover:text-amber-400 transition-colors font-medium"
          >
            تحميل الحزمة الكاملة (shulker-guard-26.2.zip)
          </button>
        </div>
      </footer>
    </div>
  );
}
