import React from 'react';
import { Calendar, CheckCircle2 } from 'lucide-react';
import { Rating } from '../../types';
import { RatingStars } from '../../components/RatingStars';

interface HouseholdRatingsViewProps {
  ratings: Rating[];
}

export const HouseholdRatingsView = ({ ratings }: HouseholdRatingsViewProps) => {
  return (
    <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/60 dark:border-zinc-800 shadow-soft overflow-hidden transition-colors">
      <div className="p-8 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/30 dark:bg-zinc-950/30 transition-colors">
        <h3 className="font-black text-xl text-zinc-900 dark:text-white tracking-tight transition-colors">Миний өгсөн үнэлгээнүүд</h3>
        <Calendar size={20} className="text-zinc-300 dark:text-zinc-600 transition-colors" />
      </div>
      <div className="divide-y divide-zinc-100 dark:divide-zinc-800 transition-colors">
        {ratings.length > 0 ? (
          ratings.map(rating => (
            <div key={rating.id} className="p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-all group">
              <div className="flex items-center gap-5">
                <div className="w-12 h-12 bg-zinc-100 dark:bg-zinc-800 rounded-2xl flex items-center justify-center text-zinc-400 dark:text-zinc-500 transition-colors group-hover:bg-white dark:group-hover:bg-zinc-700 transition-all">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <h4 className="font-black text-zinc-900 dark:text-white text-lg transition-colors">{rating.workerName}</h4>
                  <p className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest mt-0.5 transition-colors">{rating.month}-р сар, {rating.year}</p>
                </div>
              </div>
              <div className="flex-1 sm:px-10">
                <div className="bg-zinc-100/50 dark:bg-zinc-800/50 p-4 rounded-2xl border border-zinc-200/50 dark:border-zinc-700/50 italic transition-colors">
                  <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed font-medium transition-colors">"{rating.comment}"</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <RatingStars rating={rating.score} size={18} />
                <span className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest transition-colors">Оноо: {rating.score}/5</span>
              </div>
            </div>
          ))
        ) : (
          <div className="p-20 text-center text-zinc-400 dark:text-zinc-600 transition-colors">
            <p className="font-bold">Одоогоор үнэлгээ өгөөгүй байна.</p>
          </div>
        )}
      </div>
    </div>
  );
};
