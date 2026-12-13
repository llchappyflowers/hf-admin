import React, { Suspense } from 'react';
import { Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { motion, AnimatePresence, LayoutGroup } from 'motion/react';
import { X, LogOut, MessageSquare, Shield, Zap } from 'lucide-react';
import { ProfileImage } from '../components/ProfileImage';
import { RatingModal } from '../components/modals/RatingModal';
import { NewChatModal } from '../components/modals/NewChatModal';
import { FileManagerModal } from '../components/modals/FileManagerModal';

export const AppLayout = () => {
  const { 
    profile, 
    user, 
    loading, 
    handleLogout, 
    handlePhotoUpload,
    showMobileSidebar,
    setShowMobileSidebar,
    conversations,
    error,
    setError
  } = useApp();
  const { theme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-zinc-950 flex items-center justify-center transition-colors">
        <div className="flex flex-col items-center gap-8">
          <div className="relative w-20 h-20">
            <div className="absolute inset-0 border-4 border-zinc-300 dark:border-white/5 rounded-full" />
            <div className="absolute inset-0 border-4 border-t-primary rounded-full animate-spin" />
          </div>
          <div className="flex flex-col items-center gap-2">
            <p className="text-zinc-900 dark:text-white font-black uppercase tracking-[0.4em] text-xs">Ачаалж байна</p>
            <div className="w-12 h-1 bg-zinc-300 dark:bg-white/10 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-primary"
                initial={{ x: '-100%' }}
                animate={{ x: '100%' }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const rolePaths: Record<string, string[]> = {
    household: ['/dashboard', '/ratings', '/blog', '/messages'],
    worker: ['/dashboard', '/ratings', '/blog', '/messages'],
    hr: ['/dashboard', '/applications', '/users', '/messages'],
    accountant: ['/dashboard', '/orders', '/ratings', '/messages'],
    relationship_manager: ['/dashboard', '/orders', '/applications', '/ratings', '/users', '/messages', '/assignments'],
  };
  const allowedPaths = rolePaths[profile.role];
  if (allowedPaths && !allowedPaths.some(path => location.pathname === path || location.pathname.startsWith(`${path}/`))) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <LayoutGroup>
      <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white font-sans flex selection:bg-primary/10 selection:text-primary overflow-hidden transition-colors">
        {/* Main Sidebar */}
        <Sidebar 
          role={profile.role} 
          profile={profile}
          onLogout={handleLogout}
          className="w-80 bg-white dark:bg-zinc-900/50 border-r border-zinc-200/50 dark:border-zinc-800/50 h-screen sticky top-0 hidden lg:flex shadow-premium z-40 transition-colors"
        />

        {/* Content Area */}
        <div className="flex-1 flex flex-col min-w-0 h-screen">
          <Navbar 
            user={user} 
            profile={profile} 
            onLogout={handleLogout} 
            onPhotoUpload={handlePhotoUpload} 
            onOpenMobileMenu={() => setShowMobileSidebar(true)}
          />

          <main className="flex-1 overflow-y-auto custom-scrollbar bg-white dark:bg-zinc-950 transition-colors">
            <div className="max-w-[1600px] mx-auto px-6 py-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={location.pathname}
                  initial={{ opacity: 0, y: 10, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.99 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  {error && (
                    <motion.div 
                      layout
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="mb-8 p-5 glass border border-red-100 dark:border-red-900/30 bg-white dark:bg-zinc-900/50 text-red-600 dark:text-red-400 rounded-3xl flex items-center gap-4 shadow-heavy shadow-red-500/5 z-20 transition-colors"
                    >
                      <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-xl text-red-500 dark:text-red-400 shadow-sm">
                        <Shield size={20} />
                      </div>
                      <div>
                        <p className="text-xs font-black uppercase tracking-wider mb-0.5">Алдаа гарлаа</p>
                        <p className="text-sm font-medium opacity-90">{error}</p>
                      </div>
                      <button 
                        onClick={() => setError(null)} 
                        className="ml-auto w-10 h-10 flex items-center justify-center hover:bg-red-100 dark:hover:bg-red-900/20 rounded-full transition-all text-xl text-red-600 dark:text-red-400"
                      >
                        ×
                      </button>
                    </motion.div>
                  )}

                  <Suspense fallback={<p role="status" className="py-12 text-center text-sm text-zinc-600 dark:text-zinc-300">Хуудас ачаалж байна…</p>}>
                    <Outlet />
                  </Suspense>
                </motion.div>
              </AnimatePresence>
            </div>
          </main>
        </div>

        {/* Mobile Sidebar Overlay */}
        <AnimatePresence>
          {showMobileSidebar && (
            <div key="mobile-sidebar-wrapper" className="fixed inset-0 z-[200] lg:hidden">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowMobileSidebar(false)}
                className="absolute inset-0 bg-black/60 dark:bg-zinc-950/60 backdrop-blur-md transition-colors"
              />
              <motion.div 
                initial={{ x: '-100%', boxShadow: '0 0 0 rgba(0,0,0,0)' }}
                animate={{ x: 0, boxShadow: '20px 0 50px rgba(0,0,0,0.3)' }}
                exit={{ x: '-100%', boxShadow: '0 0 0 rgba(0,0,0,0)' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="absolute left-0 top-0 bottom-0 w-[320px] bg-white dark:bg-zinc-900 flex flex-col transition-colors"
              >
                <div className="p-8 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary rounded-2xl flex items-center justify-center text-white shadow-lg">
                      <Zap size={20} className="fill-current" />
                    </div>
                    <h1 className="font-black text-zinc-900 dark:text-white tracking-tight text-xl">Agency Care</h1>
                  </div>
                  <button onClick={() => setShowMobileSidebar(false)} className="w-10 h-10 flex items-center justify-center bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded-xl text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-all">
                    <X size={20} />
                  </button>
                </div>
                
                <div className="flex min-h-0 flex-1 overflow-y-auto">
                  <Sidebar 
                    role={profile.role} 
                    className="w-full"
                    profile={profile}
                    onLogout={handleLogout}
                    mobile
                  />
                </div>

                <div className="p-6 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/50 transition-colors">
                  <div className="flex items-center gap-4 mb-6">
                    <ProfileImage url={profile.photoURL} name={profile.name} size="md" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-zinc-900 dark:text-white truncate">{profile.name}</p>
                      <p className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">{profile.role}</p>
                    </div>
                  </div>
                  <button 
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center gap-3 py-4 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl font-bold text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 hover:border-red-100 dark:hover:border-red-900/30 transition-all shadow-sm dark:text-red-400"
                  >
                    <LogOut size={18} />
                    Гарах
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Global Components */}
        <AnimatePresence>
          <RatingModal key="global-rating-modal" />
          <NewChatModal key="global-new-chat-modal" />
          <FileManagerModal key="global-file-manager-modal" />
        </AnimatePresence>
        
        {/* Floating Action Button */}
        {location.pathname !== '/messages' && <motion.button
          key="floating-chat-button"
          whileHover={{ scale: 1.05, rotate: 3 }}
          whileTap={{ scale: 0.95 }}
          className="fixed bottom-10 right-10 w-16 h-16 bg-primary text-white rounded-[1.5rem] shadow-[0_20px_50px_rgba(237,85,103,0.4)] flex items-center justify-center z-50 group overflow-hidden"
          onClick={() => navigate('/messages')}
        >
          <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity shimmer" />
          <MessageSquare size={28} className="relative z-10" />
          {conversations.length > 0 && (
            <span className="absolute top-4 right-4 w-3 h-3 bg-white rounded-full animate-ping"></span>
          )}
        </motion.button>}
      </div>
    </LayoutGroup>
  );
};
