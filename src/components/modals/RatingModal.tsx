import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, CheckCircle2, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const monthNames = ['1-р сар', '2-р сар', '3-р сар', '4-р сар', '5-р сар', '6-р сар', '7-р сар', '8-р сар', '9-р сар', '10-р сар', '11-р сар', '12-р сар'];

export const RatingModal = () => {
  const { 
    showRatingModal, 
    setShowRatingModal, 
    ratingForm, 
    setRatingForm, 
    isSubmitting, 
    isSuccess, 
    submitRating 
  } = useApp();

  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowRatingModal(null);
      }
    };
    if (showRatingModal) {
      window.addEventListener('keydown', handleEsc);
    }
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showRatingModal, setShowRatingModal]);

  if (!showRatingModal) return null;

  return (
    <div key="rating-modal" className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-zinc-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white dark:bg-zinc-950 w-full max-w-lg rounded-[3rem] shadow-heavy overflow-hidden"
      >
        <div className="p-8 bg-zinc-900 text-white relative overflow-hidden shrink-0">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full blur-3xl -mr-24 -mt-24"></div>
          <div className="flex items-center justify-between relative z-10">
            <div>
              <h3 className="text-3xl font-black mb-1 tracking-tight">{showRatingModal.workerName}</h3>
              <p className="text-zinc-400 text-xs font-medium uppercase tracking-widest">
                {monthNames[(showRatingModal.month ?? ratingForm.month) - 1]}, {showRatingModal.year ?? ratingForm.year}
              </p>
            </div>
            <button onClick={() => setShowRatingModal(null)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
              <X size={28} />
            </button>
          </div>
        </div>

        <div className="p-10 space-y-10">
          {/* Rate Selection */}
          <div className="space-y-6">
            <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-[0.25em] px-1">Таны үнэлгээ</label>
            <div className="flex justify-between gap-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  onClick={() => setRatingForm({ ...ratingForm, score: s })}
                  className={`flex-1 py-4 rounded-2xl flex flex-col items-center justify-center gap-3 transition-all border-2 ${ratingForm.score === s ? 'bg-zinc-900 dark:bg-zinc-800 border-zinc-900 dark:border-zinc-700 text-white shadow-xl shadow-zinc-900/20 scale-105' : 'bg-white dark:bg-zinc-900/50 border-zinc-100 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 hover:border-zinc-200 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-white'}`}
                >
                  <Star fill={ratingForm.score >= s ? 'currentColor' : 'none'} size={24} />
                  <span className="text-sm font-black tracking-tight">{s}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-[0.25em] px-1">Сэтгэгдэл</label>
            <textarea
              value={ratingForm.comment}
              onChange={(e) => setRatingForm({ ...ratingForm, comment: e.target.value })}
              className="w-full h-32 px-6 py-5 rounded-[1.5rem] bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 text-zinc-900 dark:text-white font-bold placeholder-zinc-300 dark:placeholder-zinc-600 focus:outline-none focus:ring-4 focus:ring-zinc-900/5 resize-none transition-all"
              placeholder="Бидэнд санал хүсэлтээ үлдээгээрэй..."
            />
          </div>

          <button
            onClick={submitRating}
            disabled={isSubmitting || isSuccess}
            className={`w-full py-6 rounded-[2rem] font-black flex items-center justify-center gap-3 shadow-xl transition-all ${isSuccess ? 'bg-emerald-500 text-white shadow-emerald-500/20' : 'bg-zinc-900 dark:bg-zinc-800 text-white shadow-zinc-900/20 dark:shadow-zinc-950/40 hover:scale-[1.02] active:scale-95'}`}
          >
            {isSubmitting ? (
              <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : isSuccess ? (
              <>
                <CheckCircle2 size={24} />
                Амжилттай хадгаллаа
              </>
            ) : (
              'Үнэлгээ илгээх'
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
