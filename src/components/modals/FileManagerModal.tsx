import React, { lazy, Suspense, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, CheckCircle2 } from 'lucide-react';
import { useFileManager } from '../../context/FileManagerContext';

const FileManagerGrid = lazy(() => import('../FileManagerGrid').then(module => ({ default: module.FileManagerGrid })));

export const FileManagerModal = () => {
  const { isOpen, closeFileManager, onSelectCallback } = useFileManager();

  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        closeFileManager();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleEsc);
    }
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, closeFileManager]);

  if (!isOpen) return null;

  const handleSelect = (url: string) => {
    if (onSelectCallback) {
      onSelectCallback(url);
      closeFileManager();
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={closeFileManager}
        className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
      />

      {/* Modal */}
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="file-manager-modal-title"
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative bg-white dark:bg-zinc-950 w-full max-w-5xl h-[86dvh] rounded-3xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between z-10 bg-white dark:bg-zinc-900/50 transition-colors">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center">
              <CheckCircle2 className="text-primary" size={24} />
            </div>
            <div>
              <h2 id="file-manager-modal-title" className="text-xl font-black text-zinc-900 dark:text-white tracking-tight">Файл сонгох</h2>
            </div>
          </div>

          <button
            type="button"
            aria-label="Хаах"
            onClick={closeFileManager}
            className="w-10 h-10 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500 hover:text-zinc-700 dark:hover:text-white rounded-xl flex items-center justify-center transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden p-2 sm:p-4 bg-zinc-50 dark:bg-zinc-900 transition-colors">
          <Suspense fallback={<p role="status" className="p-4 text-sm text-zinc-600 dark:text-zinc-300">Файл менежер ачаалж байна…</p>}>
            <FileManagerGrid onSelect={onSelectCallback ? handleSelect : undefined} />
          </Suspense>
        </div>
      </motion.div>
    </div>
  );
};
