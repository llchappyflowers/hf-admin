import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut, Menu, Bell, Sun, Moon, CalendarClock, Cake, ArrowRight } from 'lucide-react';
import { Order, UserProfile } from '../types';
import { ProfileImage } from './ProfileImage';
import { useTheme } from '../context/ThemeContext';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { InstallAppButton } from './InstallAppButton';
import { NavbarSearch } from './NavbarSearch';

interface BirthdayNotification {
  uid: string;
  name: string;
  birthDate: string;
  role: string;
  daysAway: number;
}

export const Navbar = ({ 
  user, 
  profile, 
  onLogout, 
  onPhotoUpload, 
  onOpenMobileMenu 
}: { 
  user: { uid: string; email: string; displayName?: string }, 
  profile: UserProfile | null, 
  onLogout: () => void, 
  onPhotoUpload: (base64: string) => void, 
  onOpenMobileMenu: () => void 
}) => {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const notificationRef = useRef<HTMLDivElement>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [endingContracts, setEndingContracts] = useState<Order[]>([]);
  const [birthdays, setBirthdays] = useState<BirthdayNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const canSeeBirthdays = profile?.role === 'admin';
  const canSeeContracts = canSeeBirthdays || profile?.role === 'accountant' || profile?.role === 'relationship_manager';

  const loadNotifications = useCallback(async () => {
    if (!canSeeContracts) return;
    setNotificationsLoading(true);
    try {
      const [contracts, upcomingBirthdays] = await Promise.allSettled([
        api.get<Order[]>('/api/orders/contracts/ending-this-month'),
        canSeeBirthdays ? api.get<BirthdayNotification[]>('/api/birthdays/upcoming') : Promise.resolve([]),
      ]);
      if (contracts.status === 'fulfilled') setEndingContracts(contracts.value);
      else console.error('Failed to fetch contract notifications:', contracts.reason);
      if (upcomingBirthdays.status === 'fulfilled') setBirthdays(upcomingBirthdays.value);
      else console.error('Failed to fetch birthday notifications:', upcomingBirthdays.reason);
    } finally {
      setNotificationsLoading(false);
    }
  }, [canSeeContracts, canSeeBirthdays]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const formatDate = (value?: string) => value ? value.slice(0, 10).replace(/-/g, '.') : '—';
  const notificationCount = endingContracts.length + (canSeeBirthdays ? birthdays.length : 0);

  return (
    <nav className="glass sticky top-0 z-[100] px-3 py-5 sm:px-8 border-b border-zinc-200/50 dark:border-zinc-700/50 backdrop-blur-xl flex items-center justify-between bg-white dark:bg-zinc-900/50 transition-colors">
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-4 lg:hidden">
          <button 
            onClick={onOpenMobileMenu}
            className="p-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all"
          >
            <Menu size={20} />
          </button>
        </div>
        
        {profile && (
          <React.Fragment key={`${user.uid}:${profile.role}`}>
            <NavbarSearch role={profile.role} />
          </React.Fragment>
        )}
      </div>
      
      <div className="flex items-center gap-1 sm:gap-3">
        <InstallAppButton />
        <div className="flex items-center gap-1 sm:mr-2 sm:gap-2">
          {canSeeContracts && (
            <div ref={notificationRef} className="relative">
              <button
                type="button"
                aria-label="Мэдэгдэл"
                aria-expanded={showNotifications}
                onClick={() => {
                  const next = !showNotifications;
                  setShowNotifications(next);
                  if (next) loadNotifications();
                }}
                className="relative rounded-xl p-2.5 text-zinc-400 transition-all hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-white"
              >
                <Bell size={20} />
                {notificationCount > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex min-w-4.5 h-4.5 items-center justify-center rounded-full border-2 border-white bg-primary px-1 text-[8px] font-black leading-none text-white dark:border-zinc-900">
                    {notificationCount > 99 ? '99+' : notificationCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.18 }}
                    className="absolute right-0 top-13 z-[150] w-[min(390px,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-900"
                  >
                    <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
                      <div>
                        <h3 className="text-sm font-black text-zinc-900 dark:text-white">Мэдэгдэл</h3>
                        <p className="mt-0.5 text-[10px] font-semibold text-zinc-400">{notificationCount} шинэ мэдээлэл</p>
                      </div>
                      {notificationsLoading && <div className="size-5 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />}
                    </div>

                    <div className="max-h-[70vh] overflow-y-auto custom-scrollbar">
                      <div className="p-3">
                        <div className="mb-2 flex items-center justify-between px-2">
                          <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                            <CalendarClock size={14} /> Энэ сард дуусах гэрээнүүд
                          </p>
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[9px] font-black text-amber-700 dark:bg-amber-950/30 dark:text-amber-400">{endingContracts.length}</span>
                        </div>
                        {endingContracts.length === 0 ? (
                          <p className="rounded-xl bg-zinc-50 px-3 py-4 text-center text-xs font-medium text-zinc-400 dark:bg-zinc-800/50">Дуусах гэрээ байхгүй</p>
                        ) : endingContracts.map(order => (
                          <button
                            key={order.id}
                            type="button"
                            onClick={() => {
                              setShowNotifications(false);
                              navigate(`/orders/${order.id}`);
                            }}
                            className="group flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-amber-50 dark:hover:bg-amber-950/20"
                          >
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"><CalendarClock size={16} /></div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-black text-zinc-800 dark:text-zinc-200">{[order.lastName, order.firstName].filter(Boolean).join(' ') || 'Нэргүй захиалагч'}</p>
                              <p className="mt-0.5 text-[10px] font-semibold text-zinc-400">Дуусах: {formatDate(order.contractEndDate)}</p>
                            </div>
                            <ArrowRight size={14} className="text-zinc-300 transition-transform group-hover:translate-x-0.5" />
                          </button>
                        ))}
                      </div>

                      {canSeeBirthdays && <div className="border-t border-zinc-100 p-3 dark:border-zinc-800">
                        <div className="mb-2 flex items-center justify-between px-2">
                          <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-pink-600 dark:text-pink-400">
                            <Cake size={14} /> Ойрын төрсөн өдрүүд
                          </p>
                          <span className="rounded-full bg-pink-50 px-2 py-0.5 text-[9px] font-black text-pink-700 dark:bg-pink-950/30 dark:text-pink-400">{birthdays.length}</span>
                        </div>
                        {birthdays.length === 0 ? (
                          <p className="rounded-xl bg-zinc-50 px-3 py-4 text-center text-xs font-medium text-zinc-400 dark:bg-zinc-800/50">Ойрын төрсөн өдөр байхгүй</p>
                        ) : birthdays.map(birthday => (
                          <div key={birthday.uid} className="flex items-center gap-3 rounded-2xl px-3 py-3 hover:bg-pink-50 dark:hover:bg-pink-950/20">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-pink-100 text-pink-600 dark:bg-pink-950/40 dark:text-pink-400"><Cake size={16} /></div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-black text-zinc-800 dark:text-zinc-200">{birthday.name}</p>
                              <p className="mt-0.5 text-[10px] font-semibold text-zinc-400">{birthday.birthDate}</p>
                            </div>
                            <span className="rounded-lg bg-pink-50 px-2 py-1 text-[9px] font-black text-pink-600 dark:bg-pink-950/30 dark:text-pink-400">
                              {birthday.daysAway === 0 ? 'Өнөөдөр' : `${birthday.daysAway} хоног`}
                            </span>
                          </div>
                        ))}
                      </div>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
          
          <button 
            onClick={() => {
              console.log('Theme toggle clicked, current theme:', theme);
              toggleTheme();
            }}
            className="p-2.5 text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-all"
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          </button>
        </div>
        
        <div className="h-8 w-[1px] bg-zinc-200/50 dark:bg-zinc-700/50 mx-2 hidden sm:block"></div>
        
        <div className="flex items-center gap-4 group cursor-pointer sm:pl-2">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-black text-zinc-900 dark:text-white leading-none mb-1 group-hover:text-primary transition-colors">{profile?.name || user.displayName}</p>
            <div className="flex items-center justify-end gap-1.5">
              <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${profile?.role === 'admin' ? 'bg-amber-500' : profile?.role === 'household' ? 'bg-blue-500' : 'bg-emerald-500'}`}></div>
              <p className="text-[9px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500 font-black">
                {profile?.role === 'admin' && 'Админ'}
                {profile?.role === 'household' && 'Айл'}
                {profile?.role === 'worker' && 'Ажилтан'}
                {profile?.role === 'hr' && 'Хүний нөөц'}
                {profile?.role === 'accountant' && 'Нягтлан'}
                {profile?.role === 'relationship_manager' && 'Харилцааны менежер'}
              </p>
            </div>
          </div>
          <div className="relative">
            <ProfileImage 
              url={profile?.photoURL} 
              name={profile?.name || user.displayName || 'U'} 
              size="md" 
              editable 
              onUpload={onPhotoUpload} 
            />
            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white dark:border-zinc-900 rounded-full"></div>
          </div>
        </div>
        
        <div className="h-8 w-[1px] bg-zinc-200/50 dark:bg-zinc-700/50 mx-2 hidden md:block"></div>
        
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onLogout}
          className="p-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-2xl transition-all group lg:ml-2"
          title="Гарах"
        >
          <LogOut size={20} className="group-hover:translate-x-0.5 transition-transform" />
        </motion.button>
      </div>
    </nav>
  );
};
