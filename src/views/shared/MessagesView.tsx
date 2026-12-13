import React from 'react';
import { motion } from 'motion/react';
import { 
  Plus, 
  MessageSquare, 
  ChevronRight, 
  Send, 
  MessageCircle, 
  X, 
  Search 
} from 'lucide-react';
import { Conversation, Message, UserProfile } from '../../types';

interface MessagesViewProps {
  profile: UserProfile | null;
  conversations: Conversation[];
  activeConversation: Conversation | null;
  messages: Message[];
  newMessage: string;
  setActiveConversation: (conv: Conversation | null) => void;
  setNewMessage: (msg: string) => void;
  sendMessage: () => void;
  setShowNewChatModal: (show: boolean) => void;
  assistantMessages: { question: string; answer: string }[];
  assistantQuestion: string;
  setAssistantQuestion: (question: string) => void;
  assistantLoading: boolean;
  assistantError: string;
  askAssistant: (question?: string) => void;
}

export const MessagesView = ({
  profile,
  conversations,
  activeConversation,
  messages,
  newMessage,
  setActiveConversation,
  setNewMessage,
  sendMessage,
  setShowNewChatModal,
  assistantMessages,
  assistantQuestion,
  setAssistantQuestion,
  assistantLoading,
  assistantError,
  askAssistant,
}: MessagesViewProps) => {
  const [assistantOpen, setAssistantOpen] = React.useState(false);
  const assistantSuggestions = [
    'Нийт захиалга хэд байна?',
    'Хүлээгдэж буй захиалга хэд вэ?',
    'Ажилтны тоо болон анкетын төлөв?',
    'Айлын хэрэглэгч хэд байна?',
    'Үнэлгээний дундаж хэд вэ?',
    'Идэвхтэй хуваарилалт хэд байна?',
  ];
  return (
    <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/60 dark:border-zinc-800 shadow-soft overflow-hidden flex h-[calc(100vh-200px)] min-h-[600px] transition-colors">
      {/* Conversations List */}
      <div className={`${assistantOpen && profile?.role === 'admin' ? 'hidden' : activeConversation ? 'hidden md:flex md:w-80' : 'flex'} w-full flex-col border-r border-zinc-100 dark:border-zinc-800 bg-zinc-50/30 dark:bg-zinc-950/30 transition-colors`}>
        <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-between transition-colors">
          <h3 className="font-black text-xl text-zinc-900 dark:text-white tracking-tight">Зурвасууд</h3>
          {profile?.role === 'admin' && <button onClick={() => setAssistantOpen((open) => !open)} className={`mr-auto ml-3 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${assistantOpen ? 'bg-primary text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'}`}><Search size={14} className="inline mr-1.5"/>Мэдээллээс асуух</button>}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowNewChatModal(true)}
            className="p-2 bg-primary text-white rounded-xl shadow-lg shadow-primary/10"
            title="Шинэ чат"
          >
            <Plus size={20} />
          </motion.button>
        </div>
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {conversations.length > 0 ? (
            conversations
              .filter((c, index, self) => self.findIndex(t => t.id === c.id) === index)
              .map(conv => {
                const otherId = conv.participants.find(id => id !== profile?.uid);
                const otherName = otherId ? conv.participantNames[otherId] : 'Unknown';
                const isActive = activeConversation?.id === conv.id;
                return (
                  <button 
                    key={conv.id}
                    onClick={() => setActiveConversation(conv)}
                    className={`w-full p-5 text-left transition-all border-b border-zinc-50 dark:border-zinc-800/50 relative group ${isActive ? 'bg-white dark:bg-zinc-800 shadow-sm' : 'hover:bg-white/50 dark:hover:bg-zinc-800/50'}`}
                  >
                    {isActive && <motion.div layoutId="active-conv-indicator" className="absolute left-0 top-4 bottom-4 w-1 bg-primary rounded-full" />}
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-zinc-100 dark:bg-zinc-800 rounded-xl flex items-center justify-center text-zinc-400 dark:text-zinc-500 font-black text-xs shrink-0 transition-colors">
                        {otherName[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                          <p className={`font-black text-sm truncate transition-colors ${isActive ? 'text-zinc-900 dark:text-white' : 'text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white'}`}>{otherName}</p>
                          <p className="text-[9px] font-black text-zinc-300 dark:text-zinc-600 uppercase tracking-widest shrink-0 ml-2">
                            {new Date(conv.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                          </p>
                        </div>
                        <p className="text-xs text-zinc-400 dark:text-zinc-500 truncate mt-0.5 font-medium">{conv.lastMessage || 'Зурвас байхгүй'}</p>
                      </div>
                    </div>
                  </button>
                );
              })
          ) : (
            <div className="p-12 text-center text-zinc-400 dark:text-zinc-600">
              <MessageSquare size={48} className="mx-auto mb-4 opacity-5 dark:opacity-10" />
              <p className="text-sm font-bold">Одоогоор харилцаа байхгүй байна.</p>
              <button 
                onClick={() => setShowNewChatModal(true)}
                className="mt-4 text-xs font-black text-zinc-900 dark:text-white hover:underline uppercase tracking-widest transition-colors"
              >
                Шинэ чат эхлүүлэх
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Active Chat Area */}
      <div className={`${assistantOpen && profile?.role === 'admin' ? 'flex w-full' : 'flex-1'} flex-col ${assistantOpen && profile?.role === 'admin' ? 'bg-zinc-50/40 dark:bg-zinc-950/20' : !activeConversation ? 'hidden md:flex items-center justify-center bg-zinc-50/50 dark:bg-zinc-950/50 text-zinc-400 dark:text-zinc-600' : 'flex'} transition-colors`}>
        {assistantOpen && profile?.role === 'admin' ? <>
          <div className="px-5 py-4 sm:px-8 border-b border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900"><div className="mx-auto flex max-w-5xl items-center gap-3"><div className="w-10 h-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center"><MessageCircle size={20}/></div><div><p className="font-black text-sm text-zinc-900 dark:text-white">Админ мэдээллийн туслах</p><p className="text-xs text-zinc-400">Захиалга, ажилтан, айл, үнэлгээний талаар асуугаарай</p></div></div></div>
          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-6 sm:px-8 space-y-5 bg-zinc-50/30 dark:bg-zinc-950/20">
            <div className="mx-auto max-w-5xl space-y-5">
            {assistantMessages.length === 0 && <div className="max-w-3xl mx-auto mt-8 text-center"><div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary mx-auto mb-4 flex items-center justify-center"><MessageCircle size={26}/></div><p className="font-bold text-zinc-700 dark:text-zinc-300">Сайн байна уу! Ямар мэдээлэл хэрэгтэй вэ?</p><p className="text-sm text-zinc-400 mt-2 mb-6">Доорх асуултаас сонгох эсвэл өөрийн асуултыг бичээрэй.</p><div className="flex flex-wrap justify-center gap-2.5">{assistantSuggestions.map((suggestion) => <button key={suggestion} onClick={() => askAssistant(suggestion)} disabled={assistantLoading} className="rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-600 dark:text-zinc-300 hover:border-primary hover:text-primary hover:shadow-sm disabled:opacity-50 transition-all">{suggestion}</button>)}</div></div>}
            {assistantMessages.map((item, index) => <div key={`${index}-${item.question}`} className="space-y-3"><div className="flex justify-end"><div className="max-w-[80%] rounded-2xl rounded-tr-none bg-primary px-4 py-3 text-sm text-white">{item.question}</div></div><div className="flex justify-start"><div className="max-w-[90%] whitespace-pre-line rounded-2xl rounded-tl-none border border-zinc-100 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-4 py-3 text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">{item.answer}</div></div></div>)}
            {assistantMessages.length > 0 && <div className="flex flex-wrap gap-2">{assistantSuggestions.map((suggestion) => <button key={suggestion} onClick={() => askAssistant(suggestion)} disabled={assistantLoading} className="rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-1.5 text-[11px] font-semibold text-zinc-500 hover:border-primary hover:text-primary disabled:opacity-50">{suggestion}</button>)}</div>}
            {assistantLoading && <p className="text-sm text-zinc-400 animate-pulse">Мэдээлэл шалгаж байна…</p>}
            {assistantError && <p role="alert" className="text-sm text-red-500">{assistantError}</p>}
            </div>
          </div>
          <div className="shrink-0 px-4 py-4 sm:px-8 border-t border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900"><div className="mx-auto max-w-5xl"><div className="flex gap-3 items-center bg-zinc-50 dark:bg-zinc-800 p-2 rounded-2xl border border-zinc-200/70 dark:border-zinc-700 focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/5"><input value={assistantQuestion} onChange={(e) => setAssistantQuestion(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && askAssistant()} placeholder="Админ мэдээллээс асуух…" className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm text-zinc-900 dark:text-white focus:outline-none"/><button aria-label="Асуулт илгээх" onClick={() => askAssistant()} disabled={!assistantQuestion.trim() || assistantLoading} className="bg-primary text-white p-3 rounded-xl disabled:opacity-30"><Send size={18}/></button></div><p className="mt-2 px-2 text-[11px] text-zinc-400">Enter дарж илгээнэ · Асуултаа бичих эсвэл дээрх сонголтоос сонгоно уу</p></div></div>
        </> : null}
        {!assistantOpen && activeConversation ? (
          <>
            <div className="p-5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between bg-white dark:bg-zinc-900 shadow-sm z-10 transition-colors">
              <div className="flex items-center gap-3">
                <button onClick={() => setActiveConversation(null)} className="md:hidden p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-colors">
                  <ChevronRight size={20} className="rotate-180" />
                </button>
                <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white font-black text-sm shadow-lg shadow-primary/20">
                  {activeConversation.participants.find(id => id !== profile?.uid) ? activeConversation.participantNames[activeConversation.participants.find(id => id !== profile?.uid)!][0] : '?'}
                </div>
                <div>
                  <p className="font-black text-sm text-zinc-900 dark:text-white transition-colors">
                    {activeConversation.participants.find(id => id !== profile?.uid) ? activeConversation.participantNames[activeConversation.participants.find(id => id !== profile?.uid)!] : 'Chat'}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                    <p className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Идэвхтэй</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar bg-zinc-50/20 dark:bg-zinc-950/20 transition-colors">
              {messages.map((msg, idx) => {
                const isMe = msg.senderId === profile?.uid;
                const prevMsg = messages[idx - 1];
                const showTime = !prevMsg || new Date(msg.createdAt).getTime() - new Date(prevMsg.createdAt).getTime() > 300000;
                
                return (
                  <div key={msg.id} className="space-y-2">
                    {showTime && (
                      <div className="flex justify-center">
                        <span className="text-[9px] font-black text-zinc-300 dark:text-zinc-600 uppercase tracking-[0.2em] bg-white dark:bg-zinc-800 px-3 py-1 rounded-full border border-zinc-100 dark:border-zinc-700 transition-colors">
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    )}
                    <div className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        className={`max-w-[75%] p-4 rounded-2xl text-sm font-medium shadow-sm transition-all ${isMe ? 'bg-primary text-white rounded-tr-none' : 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-200 rounded-tl-none border border-zinc-100 dark:border-zinc-700'}`}
                      >
                        <p className="leading-relaxed">{msg.text}</p>
                      </motion.div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="p-6 border-t border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 transition-colors">
              <div className="flex gap-3 items-center bg-zinc-50 dark:bg-zinc-800 p-2 rounded-2xl border border-zinc-200/50 dark:border-zinc-700 focus-within:border-zinc-900/20 dark:focus-within:border-white/20 focus-within:bg-white dark:focus-within:bg-zinc-950 focus-within:ring-4 focus-within:ring-primary/5 transition-all outline-none">
                <input 
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Зурвас бичих..."
                  className="flex-1 bg-transparent border-none px-4 py-2 text-sm text-zinc-900 dark:text-white focus:outline-none font-medium placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                />
                <motion.button 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={sendMessage}
                  disabled={!newMessage.trim()}
                  className="bg-primary text-white p-3 rounded-xl hover:bg-primary-hover transition-all disabled:opacity-30 shadow-lg shadow-primary/20"
                >
                  <Send size={18} />
                </motion.button>
              </div>
            </div>
          </>
        ) : !assistantOpen ? (
          <div className="text-center p-12">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="w-20 h-20 bg-zinc-100 dark:bg-zinc-800 rounded-3xl flex items-center justify-center text-zinc-300 dark:text-zinc-700 mx-auto mb-6 transition-colors">
                <MessageCircle size={40} />
              </div>
              <h4 className="text-lg font-black text-zinc-900 dark:text-white mb-2">Харилцаагаа сонгоно уу</h4>
              <p className="text-sm font-bold text-zinc-400 dark:text-zinc-500 max-w-[240px] mx-auto transition-colors">Зүүн талын жагсаалтаас сонгох эсвэл шинээр эхлүүлнэ үү.</p>
            </motion.div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
