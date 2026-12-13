import React from 'react';
import { motion } from 'motion/react';
import { TrendingUp } from 'lucide-react';

export const StatsCard = ({ 
  title, 
  value, 
  icon: Icon, 
  trend, 
  color 
}: { 
  title: string, 
  value: string | number, 
  icon: any, 
  trend?: string, 
  color: string 
}) => {
  // Use a more robust way to handle the background color
  // Since 'primary' is custom, we handle it explicitly
  const isPrimary = color.includes('primary');
  const textColorClass = color.replace('bg-', 'text-');
  
  // Custom logic for the background
  // If it's primary, we use a light background using tailwind's opacity
  // Otherwise, we try to use the -50 variant for standard colors
  const bgClass = isPrimary 
    ? 'bg-rose-50 text-primary' 
    : `${color.replace('500', '50')} ${textColorClass}`;
  
  return (
    <motion.div 
      whileHover={{ y: -5, scale: 1.02 }}
      className="bg-white dark:bg-zinc-900 p-6 rounded-[2rem] border border-zinc-100 dark:border-zinc-800 shadow-premium overflow-hidden relative group transition-all duration-300 h-full"
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-zinc-50 dark:bg-zinc-800 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-zinc-100/50 dark:group-hover:bg-zinc-700/50 transition-colors" />
      
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-6">
          <div className={`p-4 rounded-2xl ${bgClass} shadow-sm border border-white dark:border-zinc-700 group-hover:scale-110 transition-transform duration-500`}>
            {Icon && <Icon size={24} />}
          </div>
          {trend && (
            <div className="flex flex-col items-end">
              <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 px-2.5 py-1.5 rounded-xl flex items-center gap-1 uppercase tracking-wider shadow-sm border border-emerald-100/50 dark:border-emerald-900/30">
                <TrendingUp size={12} />
                {trend}
              </span>
            </div>
          )}
        </div>
        
        <div>
          <p className="text-zinc-400 dark:text-zinc-500 text-[10px] font-black uppercase tracking-[0.15em] mb-1.5">{title}</p>
          <h3 className="text-3xl font-black text-zinc-900 dark:text-white tracking-tighter tabular-nums">{value}</h3>
        </div>
      </div>
      
      {/* Shimmer Effect */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-700">
        <div className="shimmer h-full w-full" />
      </div>
    </motion.div>
  );
};
