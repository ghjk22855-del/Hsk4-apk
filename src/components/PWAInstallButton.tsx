import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, inIframe, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
      return;
    }
    setShowGuide(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 bg-[#131B2E] border border-slate-700/80 rounded-lg hover:bg-[#19233B] hover:text-white transition-colors whitespace-nowrap shrink-0"
        title="Установить приложение на телефон или компьютер"
      >
        <Download className="w-3.5 h-3.5 text-[#FCA5A5]" />
        <span className="hidden sm:inline">Насби барнома</span>
        <span className="sm:hidden">Насб</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="bg-[#111827] border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#DC2626]/15 border border-[#DC2626]/30 flex items-center justify-center text-[#FCA5A5] shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h3
                    id="pwa-install-title"
                    className="text-base font-bold text-white"
                  >
                    Установить как приложение
                  </h3>
                  <p className="text-xs text-slate-400">
                    Работает офлайн на телефоне и ПК
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg"
                aria-label="Закрыть"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {inIframe && (
              <div className="rounded-xl bg-[#0B101D] border border-slate-800 p-4 space-y-3">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Сейчас приложение открыто во встроенном окне предпросмотра —
                  браузер разрешает установку только из отдельной вкладки.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#DC2626] rounded-lg hover:bg-[#B91C1C] transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Открыть в новой вкладке</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 bg-[#131B2E] border border-slate-700 rounded-lg hover:bg-[#19233B] transition-colors"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Скопировано</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Копировать ссылку</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {isIOS ? (
              <ol className="text-sm text-slate-200 space-y-2.5">
                <li className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-slate-800 text-xs font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    Откройте в Safari и нажмите{' '}
                    <span className="inline-flex items-center gap-1 font-semibold text-white">
                      <Share className="w-3.5 h-3.5 text-[#FCA5A5]" />{' '}
                      Поделиться
                    </span>
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-slate-800 text-xs font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Выберите{' '}
                    <strong className="text-white">
                      «На экран «Домой»»
                    </strong>
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-slate-800 text-xs font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    Нажмите <strong className="text-white">Добавить</strong>
                  </span>
                </li>
              </ol>
            ) : (
              <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <div className="rounded-xl bg-[#131B2E]/70 border border-slate-800/80 p-3 space-y-1">
                  <div className="font-semibold text-white">
                    Android / Компьютер (Chrome, Edge):
                  </div>
                  <p className="text-slate-400">
                    Откройте в отдельной вкладке и нажмите{' '}
                    <strong className="text-slate-200">«Насби барнома»</strong>{' '}
                    или значок установки{' '}
                    <strong className="text-slate-200">⋮ → Установить приложение</strong>
                    .
                  </p>
                </div>
                <div className="rounded-xl bg-[#131B2E]/70 border border-slate-800/80 p-3 space-y-1">
                  <div className="font-semibold text-white">
                    iPhone / iPad (Safari):
                  </div>
                  <p className="text-slate-400">
                    Нажмите{' '}
                    <strong className="text-slate-200">Поделиться</strong> →{' '}
                    <strong className="text-slate-200">
                      «На экран «Домой»»
                    </strong>
                    .
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 text-sm font-semibold text-slate-200 bg-[#131B2E] border border-slate-700 rounded-xl hover:bg-[#19233B] hover:text-white transition-colors"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </>
  );
}
