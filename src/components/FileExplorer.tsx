import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode, FileJson, FileText, FolderOpen, Search } from 'lucide-react';
import { ModProjectFile } from '../data/modFiles';

interface FileExplorerProps {
  files: ModProjectFile[];
}

function FileIcon({ language }: { language: ModProjectFile['language'] }) {
  switch (language) {
    case 'json':
      return <FileJson className="w-4 h-4 text-amber-400 shrink-0" />;
    case 'java':
      return <FileCode className="w-4 h-4 text-sky-400 shrink-0" />;
    case 'yaml':
      return <FileCode className="w-4 h-4 text-emerald-400 shrink-0" />;
    case 'groovy':
      return <FileCode className="w-4 h-4 text-cyan-400 shrink-0" />;
    default:
      return <FileText className="w-4 h-4 text-slate-400 shrink-0" />;
  }
}

export const FileExplorer: React.FC<FileExplorerProps> = ({ files }) => {
  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path ?? '');
  const [query, setQuery] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return files;
    return files.filter(
      (f) => f.path.toLowerCase().includes(q) || f.description.toLowerCase().includes(q)
    );
  }, [files, query]);

  const activeFile = useMemo(() => {
    return files.find((f) => f.path === selectedPath) ?? filteredFiles[0] ?? files[0];
  }, [files, filteredFiles, selectedPath]);

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadSingle = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const fileName = activeFile.path.split('/').pop() ?? 'file.txt';
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const lineCount = activeFile ? activeFile.content.split('\n').length : 0;

  return (
    <section id="files" className="scroll-mt-24">
      <div className="mb-6">
        <p className="text-xs font-medium text-sky-400 mb-1">هيكل المشروع الكامل</p>
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-100">
          ملفات المود ومجلد البناء لـ GitHub
        </h2>
        <p className="text-sm text-slate-400 mt-2 max-w-2xl">
          جميع الملفات متوفرة مباشرة داخل مجلد <span className="font-mono text-slate-200">shulker-guard-26.2</span> وجاهزة للتحميل كملف ZIP واحد أو نسخ أي ملف منفرد.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#212A3B] rounded-xl overflow-hidden bg-[#0E121B]">
        {/* File Tree Sidebar */}
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-l border-[#212A3B] bg-[#111622] flex flex-col">
          <div className="p-3 border-b border-[#1E2636]">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-2.5">
              <FolderOpen className="w-4 h-4 text-amber-400" />
              <span className="font-mono">shulker-guard-26.2/</span>
              <span className="text-slate-500 mr-auto tabular-nums">{files.length} ملف</span>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث عن ملف..."
                className="w-full bg-[#0B0E14] border border-[#242E42] rounded-md pr-9 pl-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
              />
            </div>
          </div>

          <div className="overflow-y-auto max-h-[460px] p-2 space-y-0.5">
            {filteredFiles.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-slate-500">
                لا توجد ملفات مطابقة للبحث.
              </div>
            ) : (
              filteredFiles.map((file) => {
                const isSelected = activeFile?.path === file.path;
                const shortName = file.path.split('/').pop();
                const dir = file.path.includes('/')
                  ? file.path.slice(0, file.path.lastIndexOf('/'))
                  : '';
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`w-full text-right px-2.5 py-2 rounded-md transition-colors flex items-start gap-2.5 ${
                      isSelected
                        ? 'bg-[#1D2638] text-slate-100'
                        : 'text-slate-300 hover:bg-[#171E2D]'
                    }`}
                  >
                    <div className="mt-0.5">
                      <FileIcon language={file.language} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-xs truncate text-left" dir="ltr">
                        {shortName}
                      </div>
                      {dir && (
                        <div className="font-mono text-[10px] text-slate-500 truncate text-left" dir="ltr">
                          {dir}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Code Viewer */}
        <div className="lg:col-span-8 flex flex-col min-w-0">
          {activeFile && (
            <>
              <div className="px-4 py-3 border-b border-[#1E2636] bg-[#111622] flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-xs text-slate-100 truncate text-left" dir="ltr">
                    {activeFile.path}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5 truncate">
                    {activeFile.description} ·{' '}
                    <span className="font-mono tabular-nums">{lineCount} سطر</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#2A354B] text-slate-200 hover:bg-[#1B2436] transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        تم النسخ
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        نسخ
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSingle}
                    className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#2A354B] text-slate-200 hover:bg-[#1B2436] transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    تنزيل
                  </button>
                </div>
              </div>

              <div className="overflow-auto max-h-[460px] p-4 bg-[#0B0E14]" dir="ltr">
                <pre className="font-mono text-xs leading-6 text-slate-200 whitespace-pre">
                  <code>{activeFile.content}</code>
                </pre>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};
