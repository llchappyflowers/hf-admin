import React, { useMemo } from 'react';
import { Award, MessageSquareText, Star, TrendingDown, TrendingUp, UsersRound } from 'lucide-react';
import { Rating, UserRole } from '../types';
import { getRatingColor, RatingStars } from './RatingStars';

interface RatingStatisticsProps {
  ratings: Rating[];
  role: UserRole;
}

const monthLabel = (month: number, year: number) => `${year}.${String(month).padStart(2, '0')}`;

export const RatingStatistics = ({ ratings, role }: RatingStatisticsProps) => {
  const statistics = useMemo(() => {
    const total = ratings.length;
    const average = total ? ratings.reduce((sum, rating) => sum + rating.score, 0) / total : 0;
    const distribution = [5, 4, 3, 2, 1].map(score => ({
      score,
      count: ratings.filter(rating => rating.score === score).length,
    }));
    const fiveStarCount = distribution[0].count;
    const commentCount = ratings.filter(rating => rating.comment?.trim()).length;
    const workers = new Set(ratings.map(rating => rating.workerId).filter(Boolean)).size;

    const entityRatings = new Map<string, { name: string; scores: number[] }>();
    ratings.forEach(rating => {
      const id = role === 'worker' ? rating.householdId : rating.workerId;
      const name = role === 'worker' ? rating.householdName : rating.workerName;
      if (!id || !name) return;
      const entity = entityRatings.get(id) ?? { name, scores: [] };
      entity.scores.push(rating.score);
      entityRatings.set(id, entity);
    });
    const ranked = Array.from(entityRatings.values())
      .map(entity => ({
        name: entity.name,
        count: entity.scores.length,
        average: entity.scores.reduce((sum, score) => sum + score, 0) / entity.scores.length,
      }))
      .sort((a, b) => b.average - a.average || b.count - a.count || a.name.localeCompare(b.name));
    const highest = ranked[0] ?? null;
    const lowest = ranked.length > 1 ? ranked.at(-1) ?? null : ranked[0] ?? null;

    const periods = new Map<string, { month: number; year: number; scores: number[] }>();
    ratings.forEach(rating => {
      const key = `${rating.year}-${String(rating.month).padStart(2, '0')}`;
      const period = periods.get(key) ?? { month: rating.month, year: rating.year, scores: [] };
      period.scores.push(rating.score);
      periods.set(key, period);
    });
    const trend = Array.from(periods.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([, period]) => ({
        label: monthLabel(period.month, period.year),
        average: period.scores.reduce((sum, score) => sum + score, 0) / period.scores.length,
        count: period.scores.length,
      }));
    const previous = trend.at(-2)?.average;
    const latest = trend.at(-1)?.average;
    const change = previous != null && latest != null ? latest - previous : null;

    return { total, average, distribution, fiveStarCount, commentCount, workers, trend, change, highest, lowest };
  }, [ratings, role]);

  const cards = [
    {
      label: 'Дундаж үнэлгээ',
      value: statistics.average.toFixed(1),
      detail: '5.0 онооноос',
      icon: Star,
      color: 'text-amber-500',
      background: 'bg-amber-50 dark:bg-amber-500/10',
    },
    {
      label: 'Нийт үнэлгээ',
      value: statistics.total.toLocaleString(),
      detail: `${statistics.workers} ажилтан`,
      icon: UsersRound,
      color: 'text-blue-500',
      background: 'bg-blue-50 dark:bg-blue-500/10',
    },
    {
      label: '5 одтой үнэлгээ',
      value: `${statistics.total ? Math.round((statistics.fiveStarCount / statistics.total) * 100) : 0}%`,
      detail: `${statistics.fiveStarCount} үнэлгээ`,
      icon: TrendingUp,
      color: 'text-emerald-500',
      background: 'bg-emerald-50 dark:bg-emerald-500/10',
    },
    {
      label: 'Сэтгэгдэлтэй',
      value: `${statistics.total ? Math.round((statistics.commentCount / statistics.total) * 100) : 0}%`,
      detail: `${statistics.commentCount} сэтгэгдэл`,
      icon: MessageSquareText,
      color: 'text-violet-500',
      background: 'bg-violet-50 dark:bg-violet-500/10',
    },
  ];

  return (
    <section className="space-y-5" aria-labelledby="rating-statistics-title">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-500">Тойм</p>
          <h2 id="rating-statistics-title" className="mt-1 text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
            Үнэлгээний статистик
          </h2>
        </div>
        {statistics.change != null && (
          <div className={`flex items-center gap-1.5 text-xs font-black ${statistics.change >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
            {statistics.change >= 0 ? <TrendingUp size={15} /> : <TrendingDown size={15} />}
            Өмнөх сараас {statistics.change >= 0 ? '+' : ''}{statistics.change.toFixed(1)}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(card => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-3xl border border-zinc-200/70 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400">{card.label}</p>
                  <p className="mt-2 text-3xl font-black tracking-tight text-zinc-900 dark:text-white">{card.value}</p>
                  <p className="mt-1 text-[11px] font-semibold text-zinc-400 dark:text-zinc-500">{card.detail}</p>
                </div>
                <div className={`rounded-2xl p-3 ${card.background}`}>
                  <Icon size={20} className={card.color} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {statistics.highest && statistics.lowest && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            { label: 'Хамгийн өндөр үнэлгээтэй', entity: statistics.highest, icon: Award, accent: 'text-emerald-500', surface: 'border-emerald-200/70 bg-emerald-50/60 dark:border-emerald-500/20 dark:bg-emerald-500/5' },
            { label: 'Хамгийн бага үнэлгээтэй', entity: statistics.lowest, icon: TrendingDown, accent: 'text-red-500', surface: 'border-red-200/70 bg-red-50/60 dark:border-red-500/20 dark:bg-red-500/5' },
          ].map(item => {
            const Icon = item.icon;
            return (
              <div key={item.label} className={`flex items-center justify-between gap-5 rounded-3xl border p-5 ${item.surface}`}>
                <div className="min-w-0">
                  <p className={`flex items-center gap-2 text-xs font-black ${item.accent}`}><Icon size={15} />{item.label}</p>
                  <p className="mt-2 truncate text-xl font-black text-zinc-900 dark:text-white">{item.entity.name}</p>
                  <p className="mt-1 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">{item.entity.count} үнэлгээний дундаж</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={`text-3xl font-black ${getRatingColor(item.entity.average).text}`}>{item.entity.average.toFixed(1)}</p>
                  <div className="mt-1"><RatingStars rating={item.entity.average} size={14} /></div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="rounded-3xl border border-zinc-200/70 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="text-sm font-black text-zinc-900 dark:text-white">Онооны тархалт</h3>
          <div className="mt-5 space-y-3">
            {statistics.distribution.map(item => {
              const percentage = statistics.total ? (item.count / statistics.total) * 100 : 0;
              const color = getRatingColor(item.score);
              return (
                <div key={item.score} className="grid grid-cols-[34px_1fr_36px] items-center gap-3 text-xs">
                  <span className={`flex items-center gap-1 font-black ${color.text}`}>{item.score}<Star size={11} className={`${color.fill} ${color.text}`} /></span>
                  <div className="h-2.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div className={`h-full rounded-full transition-all duration-500 ${color.bar}`} style={{ width: `${percentage}%` }} />
                  </div>
                  <span className="text-right font-bold text-zinc-400">{item.count}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-zinc-200/70 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-zinc-900 dark:text-white">Сүүлийн 6 сарын дундаж</h3>
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Оноо / 5</span>
          </div>
          {statistics.trend.length ? (
            <div className="mt-5 flex h-32 items-end gap-3" role="img" aria-label="Сүүлийн саруудын дундаж үнэлгээ">
              {statistics.trend.map(period => (
                <div key={period.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className={`text-[11px] font-black ${getRatingColor(period.average).text}`}>{period.average.toFixed(1)}</span>
                  <div className={`w-full max-w-12 rounded-t-xl ${getRatingColor(period.average).bar}`} style={{ height: `${Math.max((period.average / 5) * 76, 8)}px` }} title={`${period.count} үнэлгээ`} />
                  <span className="text-[9px] font-bold text-zinc-400">{period.label}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-32 items-center justify-center text-sm font-semibold text-zinc-400">Харуулах өгөгдөл алга</div>
          )}
        </div>
      </div>
    </section>
  );
};
