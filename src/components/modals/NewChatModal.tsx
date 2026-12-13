import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Search, MessageSquare, ChevronRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProfileImage } from '../ProfileImage';

export const NewChatModal = () => {
  const { 
    showNewChatModal, 
    setShowNewChatModal, 
    workers, 
    households, 
    profile, 
    startConversation,
    fetchUsers,
  } = useApp();
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (showNewChatModal) void fetchUsers();
  }, [showNewChatModal, fetchUsers]);

  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowNewChatModal(false);
      }
    };
    if (showNewChatModal) {
      window.addEventListener('keydown', handleEsc);
    }
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showNewChatModal, setShowNewChatModal]);

  if (!showNewChatModal) return null;

  const allUsers = [...workers, ...households].filter(u => u.uid !== profile?.uid);
  const filteredUsers = allUsers.filter(u => 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    u.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div key="new-chat-modal" className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-zinc-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white dark:bg-zinc-950 w-full max-w-md rounded-[2.5rem] shadow-heavy overflow-hidden flex flex-col max-h-[80vh]"
      >
        <div className="p-8 bg-primary text-white relative overflow-hidden shrink-0">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -mr-16 -mt-16"></div>
          <div className="flex items-center justify-between relative z-10">
            <div>
              <h3 className="text-2xl font-black mb-1 tracking-tight">Шинэ чат</h3>
              <p className="text-zinc-400 text-xs font-medium uppercase tracking-widest">Select a user to message</p>
            </div>
            <button onClick={() => setShowNewChatModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
              <X size={24} />
            </button>
          </div>
        </div>
        
        <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 shrink-0">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
            <input 
              type="text"
              placeholder="Хэрэглэгч хайх..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-6 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-800 text-sm font-bold text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/10 transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          {filteredUsers.length > 0 ? (
            <div className="space-y-1">
              {filteredUsers.map((user) => (
                <button
                  key={user.uid}
                  onClick={() => startConversation(user)}
                  className="w-full flex items-center gap-4 p-4 rounded-2xl hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-all group active:scale-[0.98]"
                >
                  <ProfileImage url={user.photoURL} name={user.name} size="md" />
                  <div className="flex-1 text-left min-w-0">
                    <p className="text-sm font-black text-zinc-900 dark:text-white truncate">{user.name}</p>
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest truncate">{user.role}</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 opacity-0 group-hover:opacity-100 transition-all group-hover:bg-primary group-hover:text-white">
                    <ChevronRight size={18} />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 px-8 text-center">
              <div className="w-16 h-16 bg-zinc-50 dark:bg-zinc-800 rounded-2xl flex items-center justify-center text-zinc-200 dark:text-zinc-700 mb-4 transition-colors">
                <Search size={32} />
              </div>
              <p className="text-zinc-500 font-bold text-sm">Хэрэглэгч олдсонгүй</p>
              <p className="text-zinc-400 text-xs mt-1">Өөр нэрээр хайж үзнэ үү.</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
