import React from 'react';
import { NavLink } from 'react-router-dom';
import { ImageIcon, ChevronRight, LogOut } from 'lucide-react';
import { assignmentMenuItem, menuItems } from '../navigation';
import { UserRole } from '../types';
import { useApp } from '../context/AppContext';
import { motion } from 'motion/react';
import { ProfileImage } from './ProfileImage';
import { useLocation } from 'react-router-dom';

export const Sidebar = ({ role, className = '', profile, onLogout, mobile = false }: { role: UserRole; className?: string; profile?: { name: string; photoURL?: string }; onLogout?: () => void; mobile?: boolean }) => {
  const { setShowMobileSidebar, categories } = useApp();
  const location = useLocation();
  const handleItemClick = () => setShowMobileSidebar(false);

  const items = menuItems[role] || [];
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `group relative flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-sm transition-colors duration-200 ${
      isActive
        ? 'border-rose-100 bg-rose-50/70 font-bold text-zinc-900 shadow-sm dark:border-rose-900/40 dark:bg-rose-950/25 dark:text-white'
        : 'border-transparent font-semibold text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-white'
    }`;

  const renderItem = (item: (typeof items)[number]) => (
    <NavLink key={item.id} to={item.path} end={item.path === '/dashboard' || item.path === '/articles'} onClick={handleItemClick} className={linkClass}>
      {({ isActive }) => (
        <>
          {isActive && <motion.span layoutId="sidebar-active" className="absolute -left-5 h-7 w-1 rounded-r-full bg-primary" transition={{ type: 'spring', stiffness: 300, damping: 30 }} />}
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${isActive ? 'bg-white text-primary shadow-sm dark:bg-zinc-800' : 'text-zinc-400 group-hover:text-zinc-700 dark:text-zinc-500 dark:group-hover:text-zinc-200'}`}>
            <item.icon size={18} strokeWidth={isActive ? 2.3 : 2} />
          </span>
          <span className="flex-1">{item.label}</span>
          <ChevronRight size={15} className={`transition-all ${isActive ? 'text-primary' : '-translate-x-1 text-zinc-300 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 dark:text-zinc-600'}`} />
        </>
      )}
    </NavLink>
  );

  return (
    <aside className={`flex min-h-0 shrink-0 flex-col bg-white transition-colors dark:bg-zinc-900 ${className}`}>
      <div className="shrink-0 border-b border-zinc-100 px-7 py-7 dark:border-zinc-800">
        <div className="h-24 text-center">
          <img src="/logo.png" alt="Happy Flowers" className="mx-auto h-full w-full object-contain" />
        </div>
      </div>

      <nav className={`custom-scrollbar min-h-0 flex-1 space-y-5 px-5 py-5 ${mobile ? '' : 'overflow-y-auto'}`}>
        <section>
          <h2 className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[0.22em] text-zinc-400 dark:text-zinc-500">Үндсэн цэс</h2>
          <div className="space-y-1">{items.slice(0, role === 'admin' ? 6 : items.length).map(renderItem)}</div>
        </section>

        {role === 'admin' && (
          <>
            <section>
              <h2 className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[0.22em] text-zinc-400 dark:text-zinc-500">Админ удирдлага</h2>
              <div className="space-y-1">
                <NavLink to={assignmentMenuItem.path} onClick={handleItemClick} className={linkClass}>
                  {({ isActive }) => <><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isActive ? 'bg-white text-primary shadow-sm dark:bg-zinc-800' : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-300'}`}><assignmentMenuItem.icon size={19} /></span><span className="flex-1">{assignmentMenuItem.label}</span><ChevronRight size={15} className="text-zinc-300 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100 dark:text-zinc-600" /></>}
                </NavLink>
                <div className="space-y-1">
                  {items.slice(6, 8).map(renderItem)}
                  {categories.filter(category => category.isExtended).map(category => {
                    const path = `/articles/category/${category.id}`;
                    const active = location.pathname === path || location.pathname.startsWith(`${path}/`);
                    return <NavLink key={category.id} to={path} onClick={handleItemClick} className={linkClass({ isActive: active })}>
                      <span className={`ml-5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${active ? 'bg-white text-primary' : 'text-zinc-400'}`}><ImageIcon size={15} /></span>
                      <span className="flex-1 truncate">{category.name}</span><ChevronRight size={15} className={active ? 'text-primary' : 'text-zinc-300 opacity-0 group-hover:opacity-100'} />
                    </NavLink>;
                  })}
                </div>
              </div>
            </section>
            <section>
              <h2 className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[0.22em] text-zinc-400 dark:text-zinc-500">Систем</h2>
              <div className="space-y-1">{items.slice(8).map(renderItem)}</div>
            </section>
          </>
        )}
      </nav>
      {!mobile && profile && (
        <div className="shrink-0 border-t border-zinc-100 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center gap-3 rounded-2xl bg-zinc-50 p-3 dark:bg-zinc-800/70">
            <ProfileImage url={profile.photoURL} name={profile.name} size="sm" />
            <p className="min-w-0 flex-1 truncate text-sm font-bold text-zinc-800 dark:text-zinc-100">{profile.name}</p>
            {onLogout && <button onClick={onLogout} aria-label="Гарах" title="Гарах" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/40"><LogOut size={17} /></button>}
          </div>
        </div>
      )}
    </aside>
  );
};
