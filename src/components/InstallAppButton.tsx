import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Download, MoreVertical, Share, X } from 'lucide-react';
import { clearInstallPrompt, getInstallPrompt, InstallPromptEvent, subscribeToInstallPrompt } from '../pwaInstall';

export const InstallAppButton = () => {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches
      || ('standalone' in window.navigator && Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone));
    const ios = /iPad|iPhone|iPod/.test(window.navigator.userAgent)
      || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);

    setIsInstalled(standalone);
    setIsIos(ios);
    setIsAndroid(/Android/i.test(window.navigator.userAgent));
    setInstallPrompt(getInstallPrompt());

    const unsubscribeFromInstallPrompt = subscribeToInstallPrompt(setInstallPrompt);
    const handleInstalled = () => {
      setIsInstalled(true);
      clearInstallPrompt();
      setInstallPrompt(null);
    };

    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      unsubscribeFromInstallPrompt();
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const install = async () => {
    if (!installPrompt) {
      setShowGuide(true);
      return;
    }

    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') setIsInstalled(true);
      clearInstallPrompt();
      setInstallPrompt(null);
    } catch (error) {
      console.error('Native app installation prompt failed:', error);
      clearInstallPrompt();
      setInstallPrompt(null);
      setShowGuide(true);
    }
  };

  if (isInstalled) return null;

  return (
    <>
      <button
        type="button"
        onClick={install}
        className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-xs font-black text-white shadow-sm transition-all hover:bg-primary-hover active:scale-95 sm:px-4"
        aria-label="Апп болгож суулгах"
      >
        <Download size={16} />
        <span className="hidden sm:inline">Апп суулгах</span>
        <span className="hidden min-[360px]:inline sm:hidden">Суулгах</span>
      </button>

      <AnimatePresence>
        {showGuide && (
          <motion.div
            className="fixed inset-0 z-[300] flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowGuide(false)}
          >
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="install-guide-title"
              className="w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-700 dark:bg-zinc-900"
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.98 }}
              onClick={event => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    {isIos ? <Share size={21} /> : <Download size={21} />}
                  </div>
                  <h2 id="install-guide-title" className="text-lg font-black text-zinc-900 dark:text-white">Happy Flowers апп суулгах</h2>
                </div>
                <button type="button" onClick={() => setShowGuide(false)} className="rounded-xl p-2 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Хаах">
                  <X size={20} />
                </button>
              </div>

              {isIos ? (
                <ol className="mt-5 space-y-3 text-sm font-medium leading-6 text-zinc-600 dark:text-zinc-300">
                  <li className="flex gap-3"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-black text-primary">1</span><span>Safari дээр энэ сайтыг нээнэ үү.</span></li>
                  <li className="flex gap-3"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-black text-primary">2</span><span>Доод талын <Share className="mx-1 inline-block align-[-3px] text-primary" size={17} /> Хуваалцах товчийг дарна уу.</span></li>
                  <li className="flex gap-3"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-black text-primary">3</span><span>Цэснээс <strong className="font-black text-zinc-900 dark:text-white">Add to Home Screen</strong> (Нүүр дэлгэцэд нэмэх)-ийг сонгоод <strong className="font-black text-zinc-900 dark:text-white">Add</strong>-ийг дарна уу.</span></li>
                </ol>
              ) : (
                <div className="mt-4 rounded-2xl bg-zinc-50 p-4 text-sm leading-6 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  {isAndroid ? (
                    <p>Chrome-ийн цэсийг <MoreVertical className="mx-1 inline-block align-[-4px]" size={18} /> нээгээд <strong className="font-black text-zinc-900 dark:text-white">Install app</strong> эсвэл <strong className="font-black text-zinc-900 dark:text-white">Add to Home screen</strong>-ийг сонгоно уу.</p>
                  ) : (
                    <p>Хаягийн мөрөн дэх суулгах дүрсийг дарна уу. Хэрэв харагдахгүй бол Chrome эсвэл Edge-ийн цэсийг <MoreVertical className="mx-1 inline-block align-[-4px]" size={18} /> нээгээд <strong className="font-black text-zinc-900 dark:text-white">Install Happy Flowers</strong>-ийг сонгоно уу.</p>
                  )}
                </div>
              )}

              <button type="button" onClick={() => setShowGuide(false)} className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-black text-white transition-colors hover:bg-primary-hover">
                <Check size={17} /> Ойлголоо
              </button>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
