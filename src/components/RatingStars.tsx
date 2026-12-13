import React from 'react';
import { Star } from 'lucide-react';

export const ratingColorClasses = {
  1: { text: 'text-red-500', fill: 'fill-red-500', bar: 'bg-red-500', soft: 'bg-red-50 dark:bg-red-500/10' },
  2: { text: 'text-orange-500', fill: 'fill-orange-500', bar: 'bg-orange-500', soft: 'bg-orange-50 dark:bg-orange-500/10' },
  3: { text: 'text-amber-500', fill: 'fill-amber-500', bar: 'bg-amber-500', soft: 'bg-amber-50 dark:bg-amber-500/10' },
  4: { text: 'text-lime-600', fill: 'fill-lime-500', bar: 'bg-lime-500', soft: 'bg-lime-50 dark:bg-lime-500/10' },
  5: { text: 'text-emerald-500', fill: 'fill-emerald-500', bar: 'bg-emerald-500', soft: 'bg-emerald-50 dark:bg-emerald-500/10' },
} as const;

export const getRatingColor = (rating: number) => ratingColorClasses[Math.min(5, Math.max(1, Math.round(rating))) as keyof typeof ratingColorClasses];

export const RatingStars = ({ rating, size = 16 }: { rating: number, size?: number }) => (
  <div className="flex gap-1" aria-label={`${rating.toFixed(1)} од`}>
    {[1, 2, 3, 4, 5].map((star) => {
      const color = getRatingColor(rating);
      return (
        <Star
          key={star}
          size={size}
          className={`${star <= Math.round(rating) ? `${color.fill} ${color.text}` : 'text-zinc-200 dark:text-zinc-700'} transition-colors`}
        />
      );
    })}
  </div>
);
