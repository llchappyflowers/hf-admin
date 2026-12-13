import React from 'react';
import { motion } from 'motion/react';
import { Star, TrendingUp, Calendar } from 'lucide-react';
import { Rating } from '../../types';
import { RatingStars } from '../../components/RatingStars';

interface WorkerRatingsViewProps {
  ratings: Rating[];
  isAdmin?: boolean;
}

export const WorkerRatingsView = ({ ratings, isAdmin = false }: WorkerRatingsViewProps) => {
  return (
    <div className="bg-white dark:bg-zinc-900 rounded-[2rem] border border-zinc-200/60 dark:border-zinc-800 shadow-soft overflow-hidden transition-colors">
      <div className="p-8 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/30 dark:bg-zinc-950/30 transition-colors">
        <div>
          <h3 className="font-black text-2xl text-zinc-900 dark:text-white tracking-tight">{isAdmin ? 'Бүх үнэлгээ' : 'Үнэлгээний түүх'}</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium mt-1 transition-colors">{isAdmin ? 'Ажилтнуудад өгсөн үнэлгээ, сэтгэгдлүүд' : 'Айлуудаас ирсэн бүх сэтгэгдлүүд'}</p>
        </div>
        <div className="p-3 bg-white dark:bg-zinc-800 rounded-2xl shadow-sm border border-zinc-100 dark:border-zinc-700 transition-colors">
          <TrendingUp size={24} className="text-emerald-500" />
        </div>
      </div>
      <div className="divide-y divide-zinc-100 dark:divide-zinc-800 transition-colors">
        {ratings.length > 0 ? (
          ratings.map(rating => (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              key={rating.id} 
              className="p-8 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-all group"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start gap-6 mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-zinc-100 dark:bg-zinc-800 rounded-2xl flex items-center justify-center text-zinc-600 dark:text-zinc-400 font-black text-xl group-hover:bg-white dark:group-hover:bg-zinc-700 group-hover:shadow-sm transition-all shadow-zinc-200/50 dark:shadow-black/50">
                    {rating.householdName[0]}
                  </div>
                  <div>
                    <h4 className="font-black text-zinc-900 dark:text-white text-lg transition-colors">{rating.householdName}</h4>
                    {isAdmin && <p className="mt-0.5 text-xs font-bold text-zinc-600 dark:text-zinc-300">Ажилтан: {rating.workerName}</p>}
                    <div className="flex items-center gap-2 mt-1">
                      <Calendar size={12} className="text-zinc-300 dark:text-zinc-600 transition-colors" />
                      <p className="text-xs font-bold text-zinc-500 dark:text-zinc-500">{rating.month}-р сар, {rating.year}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-white dark:bg-zinc-800 px-4 py-3 rounded-2xl border border-zinc-100 dark:border-zinc-700 shadow-sm flex flex-col items-center min-w-[100px] transition-colors">
                  <RatingStars rating={rating.score} size={18} />
                  <p className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 mt-2 uppercase tracking-[0.2em]">Оноо: {rating.score}</p>
                </div>
              </div>
              <div className="bg-zinc-100/50 dark:bg-zinc-800/50 p-6 rounded-3xl border border-zinc-200/50 dark:border-zinc-700/50 relative transition-colors">
                <div className="absolute -top-2.5 left-8 w-5 h-5 bg-zinc-100/50 dark:bg-zinc-800/50 border-l border-t border-zinc-200/50 dark:border-zinc-700/50 rotate-45 transition-colors"></div>
                <p className="text-zinc-700 dark:text-zinc-300 italic leading-relaxed font-medium text-lg transition-colors">"{rating.comment || 'Тайлбар байхгүй'}"</p>
              </div>
            </motion.div>
          ))
        ) : (
          <div className="p-24 text-center text-zinc-400 dark:text-zinc-600 transition-colors">
            <Star size={80} className="mx-auto mb-6 opacity-5 dark:opacity-10" />
            <p className="text-xl font-bold text-zinc-900 dark:text-white transition-colors">Танд одоогоор үнэлгээ ирээгүй байна.</p>
          </div>
        )}
      </div>
    </div>
  );
};
