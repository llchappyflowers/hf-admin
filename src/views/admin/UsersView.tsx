import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';
import { MessageCircle, Edit3, Trash2, X, Shield, User, Mail, Briefcase, CheckCircle2, Phone, ChevronLeft, ChevronRight, Search, Plus, Lock, Calendar, Cake, KeyRound, UsersRound, Pencil, Save } from 'lucide-react';
import { ProfileImage } from '../../components/ProfileImage';
import { UserProfile, WorkerAvailability } from '../../types';
import { useApp } from '../../context/AppContext';
import { api } from '../../api';

interface TeamOption { id: string; name: string; }

interface UsersViewProps {
  allUsers: UserProfile[];
  selectedUser?: UserProfile;
  filterRole: 'all' | 'worker' | 'household';
  setFilterRole: (role: 'all' | 'worker' | 'household') => void;
  startConversation: (user: UserProfile) => void;
  currentRole: UserProfile['role'];
}

export const UsersView = ({
  allUsers,
  selectedUser,
  filterRole,
  setFilterRole,
  startConversation,
  currentRole,
}: UsersViewProps) => {
  const { updateUser, deleteUser, fetchUsers } = useApp();
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<UserProfile | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [passwordUser, setPasswordUser] = useState<UserProfile | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [teams, setTeams] = useState<TeamOption[]>([]);
  const [showTeamsModal, setShowTeamsModal] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [editingTeam, setEditingTeam] = useState<TeamOption | null>(null);
  const [teamError, setTeamError] = useState('');
  const [teamBusy, setTeamBusy] = useState(false);

  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowCreateModal(false);
        setEditingUser(null);
        setDeleteConfirmUser(null);
        setPasswordUser(null);
        setShowTeamsModal(false);
      }
    };
    if (showCreateModal || editingUser || deleteConfirmUser || passwordUser || showTeamsModal) {
      window.addEventListener('keydown', handleEsc);
    }
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showCreateModal, editingUser, deleteConfirmUser, passwordUser, showTeamsModal]);
  const [createForm, setCreateForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    birthDate: '',
    role: 'worker' as 'worker' | 'household' | 'admin',
    teamId: ''
  });
  useEffect(() => { api.get<TeamOption[]>('/api/teams').then(setTeams).catch(() => setTeams([])); }, []);
  const ITEMS_PER_PAGE = 20;

  const filteredUsers = useMemo(() => {
    if (selectedUser) return [selectedUser];
    const term = searchTerm.toLowerCase().trim();
    return (allUsers || [])
      .filter(user => currentRole === 'admin' || user.role !== 'admin')
      .filter(u => filterRole === 'all' || u.role === filterRole)
      .filter((u, index, self) => self.findIndex(t => t.uid === u.uid) === index)
      .filter(u => {
        if (!term) return true;
        const fullName = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
        return (
          fullName.includes(term) ||
          (u.email || '').toLowerCase().includes(term) ||
          (u.phone || '').includes(term) ||
          (u.birthDate || '').includes(term)
        );
      });
  }, [allUsers, filterRole, searchTerm, currentRole, selectedUser]);

  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);
  const paginatedUsers = useMemo(() => {
    const start = selectedUser ? 0 : (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredUsers.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredUsers, currentPage, selectedUser]);

  // Reset page when filter changes
  const handleFilterChange = (role: 'all' | 'worker' | 'household') => {
    setFilterRole(role);
    setCurrentPage(1);
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post('/api/users', createForm);
      setShowCreateModal(false);
      setCreateForm({ firstName: '', lastName: '', email: '', phone: '', password: '', birthDate: '', role: 'worker', teamId: '' });
      fetchUsers();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setIsSubmitting(true);
    try {
      await updateUser(editingUser.uid, {
        firstName: editingUser.firstName,
        lastName: editingUser.lastName,
        email: editingUser.email,
        phone: editingUser.phone,
        birthDate: editingUser.birthDate,
        role: editingUser.role,
        teamId: editingUser.role === 'worker' ? (editingUser.teamId || null) : null,
        availability: editingUser.availability
      });
      setEditingUser(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirmUser) return;
    setIsSubmitting(true);
    try {
      await deleteUser(deleteConfirmUser.uid);
      setDeleteConfirmUser(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordUser) return;
    setPasswordError('');
    if (newPassword.length < 6) {
      setPasswordError('Нууц үг хамгийн багадаа 6 тэмдэгт байна.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Нууц үгс таарахгүй байна.');
      return;
    }
    setIsSubmitting(true);
    try {
      await api.patch(`/api/users/${passwordUser.uid}`, { password: newPassword });
      setPasswordUser(null);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Нууц үг солих үед алдаа гарлаа.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const saveTeam = async (event: React.FormEvent) => {
    event.preventDefault(); setTeamError(''); setTeamBusy(true);
    try {
      if (editingTeam) await api.patch(`/api/teams/${editingTeam.id}`, { name: teamName });
      else await api.post('/api/teams', { name: teamName });
      setTeams(await api.get<TeamOption[]>('/api/teams'));
      setTeamName(''); setEditingTeam(null);
    } catch (error) { setTeamError(error instanceof Error ? error.message : 'Баг хадгалахад алдаа гарлаа.'); }
    finally { setTeamBusy(false); }
  };

  const removeTeam = async (team: TeamOption) => {
    setTeamBusy(true); setTeamError('');
    try {
      await api.delete(`/api/teams/${team.id}`);
      setTeams(await api.get<TeamOption[]>('/api/teams'));
    } catch (error) { setTeamError(error instanceof Error ? error.message : 'Баг устгахад алдаа гарлаа.'); }
    finally { setTeamBusy(false); }
  };

  return (
    <div className="bg-white dark:bg-zinc-900/50 p-8 rounded-3xl border border-zinc-200/60 dark:border-zinc-800/50 shadow-soft transition-colors">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight">Хэрэглэгчид</h3>
          <p className="text-zinc-500 text-sm mt-1">Бүх бүртгэлтэй ажилчид болон айлууд</p>
        </div>
        <div className="flex items-center gap-3">
          {selectedUser ? (
            <Link to="/users" className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-bold text-primary dark:border-zinc-700">Бүх хэрэглэгч</Link>
          ) : (
            <>
              <div className="relative group">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-zinc-900 transition-colors" size={16} />
                <input
                  type="text"
                  placeholder="Нэр, имэйл, утас..."
                  className="pl-10 pr-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-4 focus:ring-zinc-100/50 dark:focus:ring-zinc-700/50 focus:bg-white dark:focus:bg-zinc-700 transition-all font-medium text-sm w-56 text-zinc-900 dark:text-white"
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                />
              </div>
              <div className="flex bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl transition-colors">
                {(['all', 'worker', 'household'] as const).map(role => (
                  <button
                    key={role}
                    onClick={() => handleFilterChange(role)}
                    className={`px-4 py-2 text-xs font-bold rounded-lg uppercase tracking-tight transition-all ${filterRole === role ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'}`}
                  >
                    {role === 'all' ? 'Бүгд' : role === 'worker' ? 'Ажилтан' : 'Айл'}
                  </button>
                ))}
              </div>
            </>
          )}
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 bg-primary text-white rounded-xl font-bold text-xs uppercase tracking-tight hover:shadow-lg hover:shadow-primary/20 transition-all active:scale-95 flex items-center gap-1.5"
          >
            <Plus size={16} />
            Нэмэх
          </button>
          {currentRole === 'admin' && <button onClick={() => { setTeamError(''); setShowTeamsModal(true); }} className="px-4 py-2.5 border border-zinc-200 dark:border-zinc-700 rounded-xl font-bold text-xs uppercase tracking-tight text-zinc-600 dark:text-zinc-300 hover:border-primary hover:text-primary transition-all flex items-center gap-1.5">
            <UsersRound size={16} /> Баг удирдах
          </button>}
        </div>
      </div>

      <AnimatePresence>
        {showTeamsModal && <div className="fixed inset-0 z-[220] flex items-center justify-center p-4">
          <motion.button aria-label="Хаах" onClick={() => setShowTeamsModal(false)} className="absolute inset-0 bg-zinc-950/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div initial={{ opacity: 0, scale: .96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: .96, y: 12 }} className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
            <header className="flex shrink-0 items-center justify-between border-b border-zinc-100 p-5 dark:border-zinc-800"><div><h2 className="text-lg font-black text-zinc-900 dark:text-white">Баг удирдах</h2><p className="text-xs text-zinc-500">Баг нэмэх, нэр засах, устгах</p></div><button onClick={() => setShowTeamsModal(false)} className="rounded-xl p-2 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"><X size={20} /></button></header>
            <div className="min-h-0 space-y-4 overflow-y-auto p-5">
              <form onSubmit={saveTeam} className="flex gap-2"><input required maxLength={80} value={teamName} onChange={event => setTeamName(event.target.value)} placeholder="Багийн нэр" className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm font-semibold text-zinc-900 outline-none focus:border-primary dark:border-zinc-700 dark:bg-zinc-900 dark:text-white" />{editingTeam && <button type="button" onClick={() => { setEditingTeam(null); setTeamName(''); }} className="px-3 text-xs font-bold text-zinc-500">Болих</button>}<button disabled={teamBusy || !teamName.trim()} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{editingTeam ? <Save size={16} /> : <Plus size={16} />}{editingTeam ? 'Хадгалах' : 'Нэмэх'}</button></form>
              {teamError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600 dark:bg-red-950/40 dark:text-red-400">{teamError}</p>}
              <div className="space-y-2">{teams.map(team => {
                const count = allUsers.filter(user => user.role === 'worker' && user.teamId === team.id).length;
                return <div key={team.id} className="flex items-center justify-between rounded-xl border border-zinc-100 p-4 dark:border-zinc-800"><div><p className="font-bold text-zinc-900 dark:text-white">{team.name}</p><p className="mt-1 text-xs text-zinc-500">{count} ажилтан</p></div><div className="flex gap-1"><button title="Засах" onClick={() => { setEditingTeam(team); setTeamName(team.name); }} className="rounded-lg p-2 text-zinc-400 hover:bg-primary/10 hover:text-primary"><Pencil size={16} /></button><button title={count ? 'Ажилтантай багийг устгах боломжгүй' : 'Устгах'} disabled={teamBusy || count > 0} onClick={() => removeTeam(team)} className="rounded-lg p-2 text-zinc-400 hover:bg-red-50 hover:text-red-500 disabled:opacity-30"><Trash2 size={16} /></button></div></div>;
              })}{teams.length === 0 && <p className="py-8 text-center text-sm text-zinc-400">Баг бүртгээгүй байна.</p>}</div>
            </div>
          </motion.div>
        </div>}
      </AnimatePresence>

      {/* User count info */}
      <div className="mb-4 text-xs font-bold text-zinc-400">
        Нийт {filteredUsers.length} хэрэглэгч{totalPages > 1 && <> · Хуудас {currentPage}/{totalPages}</>}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
        <table className="w-full min-w-[860px] text-left">
          <thead className="bg-zinc-50 dark:bg-zinc-800/60">
            <tr className="text-[10px] font-black uppercase tracking-wider text-zinc-400">
              <th scope="col" className="px-5 py-3">Хэрэглэгч</th>
              <th scope="col" className="px-5 py-3">Холбоо барих</th>
              <th scope="col" className="px-5 py-3">Төрөл</th>
              <th scope="col" className="px-5 py-3">Төрсөн өдөр</th>
              <th scope="col" className="px-5 py-3">Төлөв</th>
              <th scope="col" className="px-5 py-3 text-right">Үйлдэл</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            <AnimatePresence mode="popLayout">
              {paginatedUsers.map((u, idx) => (
                <motion.tr
                  layout
                  key={u.uid}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: idx * 0.015 }}
                  className="group bg-white transition-colors hover:bg-zinc-50/80 dark:bg-zinc-900/30 dark:hover:bg-zinc-800/40"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <ProfileImage
                        url={u.photoURL ? (u.photoURL.startsWith('http') ? u.photoURL : `/uploads/users/${u.photoURL}`) : undefined}
                        name={u.name || `${u.firstName} ${u.lastName}`}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-zinc-900 dark:text-white">{[u.firstName, u.lastName].filter(Boolean).join(' ') || u.name || u.email || u.phone}</p>
                        {u.role === 'admin' && <span className="text-[10px] font-semibold text-primary">Админ</span>}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="min-w-0 space-y-1">
                      <p className="max-w-56 truncate text-xs font-medium text-zinc-600 dark:text-zinc-300">{u.email || '—'}</p>
                      <p className="text-xs text-zinc-400">{u.phone || '—'}</p>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="inline-flex rounded-lg bg-zinc-100 px-2.5 py-1 text-[10px] font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      {u.role === 'admin' ? 'Админ' : ({ worker: 'Ажилтан', household: 'Айл', hr: 'Хүний нөөц', accountant: 'Нягтлан', relationship_manager: 'Харилцааны менежер' } as Record<string, string>)[u.role] || u.role}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {u.birthDate ? <span className="inline-flex items-center gap-1.5"><Cake size={13} className="text-primary" />{u.birthDate}</span> : '—'}
                  </td>
                  <td className="px-5 py-3.5">
                    {u.role === 'worker' && u.availability ? (
                      <span className={`inline-flex rounded-lg px-2.5 py-1 text-[10px] font-bold ${u.availability === 'on-leave' ? 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400' : u.availability === 'busy' ? 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400' : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'}`}>
                        {u.availability === 'on-leave' ? 'Амралт' : u.availability === 'busy' ? 'Завгүй' : 'Идэвхтэй'}
                      </span>
                    ) : <span className="text-xs text-zinc-300 dark:text-zinc-600">—</span>}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className={`flex justify-end gap-1 ${u.role === 'admin' && currentRole !== 'admin' ? 'hidden' : 'opacity-70 transition-opacity group-hover:opacity-100'}`}>
                      <button onClick={() => { setPasswordUser(u); setNewPassword(''); setConfirmPassword(''); setPasswordError(''); }} className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-primary/10 hover:text-primary" title="Нууц үг солих" aria-label={`${u.firstName} ${u.lastName} хэрэглэгчийн нууц үг солих`}><KeyRound size={15} /></button>
                      <button onClick={() => setEditingUser(u)} className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-primary dark:hover:bg-zinc-700" title="Засах" aria-label={`${u.firstName} ${u.lastName} хэрэглэгч засах`}><Edit3 size={15} /></button>
                      <button onClick={() => setDeleteConfirmUser(u)} className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/30" title="Устгах" aria-label={`${u.firstName} ${u.lastName} хэрэглэгч устгах`}><Trash2 size={15} /></button>
                      <button onClick={() => startConversation(u)} className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-700 dark:hover:text-white" title="Чат" aria-label={`${u.firstName} ${u.lastName} хэрэглэгчтэй чатлах`}><MessageCircle size={15} /></button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
            {filteredUsers.length === 0 && (
              <tr><td colSpan={6} className="py-20 text-center text-zinc-400">
                <div className="flex flex-col items-center justify-center"><User size={40} className="mb-3 opacity-20" /><p className="text-sm font-bold">Хэрэглэгч олдсонгүй</p><p className="mt-1 text-xs opacity-60">Хайлтын утга эсвэл шүүлтүүрээ шалгана уу</p></div>
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(p => p - 1)}
            className="px-5 py-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-white dark:hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm active:scale-95 flex items-center gap-1.5 font-black text-xs uppercase tracking-widest"
          >
            <ChevronLeft size={14} />
            Өмнөх
          </button>

          <div className="flex items-center gap-1.5">
            {(() => {
              const pages: (number | string)[] = [];
              const showEllipsis = totalPages > 7;

              if (!showEllipsis) {
                for (let i = 1; i <= totalPages; i++) pages.push(i);
              } else {
                pages.push(1);
                if (currentPage > 3) pages.push('...');
                const start = Math.max(2, currentPage - 1);
                const end = Math.min(totalPages - 1, currentPage + 1);
                for (let i = start; i <= end; i++) {
                  if (!pages.includes(i)) pages.push(i);
                }
                if (currentPage < totalPages - 2) pages.push('…');
                if (!pages.includes(totalPages)) pages.push(totalPages);
              }

              return pages.map((p, i) => {
                if (typeof p === 'string') {
                  return <span key={`e${i}`} className="w-10 text-center text-zinc-300 font-black text-sm">...</span>;
                }
                return (
                  <button
                    key={p}
                    onClick={() => setCurrentPage(p)}
                    className={`w-10 h-10 rounded-xl font-black text-sm transition-all ${currentPage === p
                        ? 'bg-zinc-900 dark:bg-zinc-700 text-white shadow-md'
                        : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 hover:bg-white dark:hover:bg-zinc-700 hover:text-zinc-900 dark:hover:text-white'
                      }`}
                  >
                    {p}
                  </button>
                );
              });
            })()}
          </div>

          <button
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(p => p + 1)}
            className="px-5 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-zinc-500 hover:text-zinc-900 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm active:scale-95 flex items-center gap-1.5 font-black text-xs uppercase tracking-widest"
          >
            Дараах
            <ChevronRight size={14} />
          </button>
        </div>
      )}

      {/* Create User Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 bg-zinc-900/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-zinc-100 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-zinc-100 bg-zinc-50/50 p-6 dark:border-zinc-800 dark:bg-zinc-950/50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                    <Plus size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-zinc-900 dark:text-white">Шинэ хэрэглэгч</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Системд шинэ хэрэглэгч бүртгэх</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="p-2 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-xl text-zinc-400 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCreate} className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Овог</label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                      <input
                        type="text"
                        required
                        placeholder="Овог"
                        value={createForm.lastName}
                        onChange={e => setCreateForm({ ...createForm, lastName: e.target.value })}
                        className="w-full pl-12 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl focus:bg-white dark:focus:bg-zinc-800 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-sm font-bold text-zinc-900 dark:text-white appearance-none"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Нэр</label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                      <input
                        type="text"
                        required
                        placeholder="Нэр"
                        value={createForm.firstName}
                        onChange={e => setCreateForm({ ...createForm, firstName: e.target.value })}
                        className="w-full pl-12 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl focus:bg-white dark:focus:bg-zinc-800 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-sm font-bold text-zinc-900 dark:text-white appearance-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Имэйл хаяг</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                    <input
                      type="email"
                      required
                      placeholder="email@example.com"
                      value={createForm.email}
                      onChange={e => setCreateForm({ ...createForm, email: e.target.value })}
                      className="w-full pl-12 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl focus:bg-white dark:focus:bg-zinc-800/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-sm font-bold text-zinc-900 dark:text-white appearance-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Утас</label>
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                      <input
                        type="tel"
                        placeholder="Утасны дугаар"
                        value={createForm.phone}
                        onChange={e => setCreateForm({ ...createForm, phone: e.target.value })}
                        className="w-full pl-12 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl focus:bg-white dark:focus:bg-zinc-800 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-sm font-bold text-zinc-900 dark:text-white appearance-none"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Нууц үг</label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                      <input
                        type="password"
                        required
                        placeholder="Нууц үг"
                        value={createForm.password}
                        onChange={e => setCreateForm({ ...createForm, password: e.target.value })}
                        className="w-full pl-12 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl focus:bg-white dark:focus:bg-zinc-800 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-sm font-bold text-zinc-900 dark:text-white appearance-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Төрсөн огноо</label>
                  <div className="relative">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                    <input
                      type="date"
                      value={createForm.birthDate}
                      onChange={e => setCreateForm({ ...createForm, birthDate: e.target.value })}
                      className="w-full pl-12 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl focus:bg-white dark:focus:bg-zinc-800 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-sm font-bold text-zinc-900 dark:text-white appearance-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Эрх</label>
                  <div className="relative">
                    <Shield className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                    <select
                      value={createForm.role}
                      onChange={e => setCreateForm({ ...createForm, role: e.target.value as any, ...(e.target.value !== 'worker' ? { teamId: '' } : {}) })}
                      className="w-full pl-12 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl focus:bg-white dark:focus:bg-zinc-800 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-sm font-bold text-zinc-900 dark:text-white appearance-none"
                    >
                      <option value="worker">Ажилтан</option>
                      <option value="household">Айл</option>
                      {currentRole === 'admin' && <option value="admin">Админ</option>}
                      <option value="hr">Хүний нөөц</option>
                      <option value="accountant">Нягтлан</option>
                      <option value="relationship_manager">Харилцааны менежер</option>
                    </select>
                  </div>
                </div>

                {createForm.role === 'worker' && <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Баг</label>
                  <div className="relative"><Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} /><select value={createForm.teamId} onChange={e => setCreateForm({ ...createForm, teamId: e.target.value })} className="w-full appearance-none rounded-2xl border border-zinc-100 bg-zinc-50 py-3.5 pl-12 pr-4 text-sm font-bold text-zinc-900 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"><option value="">Баг сонгохгүй</option>{teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}</select></div>
                </div>}

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 py-4 bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-300 rounded-2xl font-bold text-sm hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all"
                  >
                    Цуцлах
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 py-4 bg-primary text-white rounded-2xl font-bold text-sm hover:shadow-lg hover:shadow-primary/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <Plus size={18} />
                        Бүртгэх
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Change User Password Modal */}
      <AnimatePresence>
        {passwordUser && (
          <div className="fixed inset-0 bg-zinc-900/60 backdrop-blur-sm z-[210] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-zinc-950 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-zinc-100 dark:border-zinc-800"
            >
              <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-950/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary"><KeyRound size={20} /></div>
                  <div>
                    <h3 className="text-lg font-black text-zinc-900 dark:text-white">Нууц үг солих</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-[240px]">{passwordUser.firstName} {passwordUser.lastName}</p>
                  </div>
                </div>
                <button type="button" onClick={() => setPasswordUser(null)} className="p-2 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-xl text-zinc-400 transition-colors" aria-label="Хаах"><X size={20} /></button>
              </div>
              <form onSubmit={handlePasswordChange} className="p-6 space-y-4">
                <div className="space-y-2">
                  <label htmlFor="user-new-password" className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Шинэ нууц үг</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                    <input id="user-new-password" type="password" required minLength={6} autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Доод тал нь 6 тэмдэгт" className="w-full pl-12 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl focus:bg-white dark:focus:bg-zinc-800 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-sm font-bold text-zinc-900 dark:text-white" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label htmlFor="user-confirm-password" className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Шинэ нууц үг давтах</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                    <input id="user-confirm-password" type="password" required minLength={6} autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Нууц үгээ дахин оруулна уу" className="w-full pl-12 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl focus:bg-white dark:focus:bg-zinc-800 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-sm font-bold text-zinc-900 dark:text-white" />
                  </div>
                </div>
                {passwordError && <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">{passwordError}</p>}
                <div className="pt-2 flex gap-3">
                  <button type="button" onClick={() => setPasswordUser(null)} className="flex-1 py-4 bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-300 rounded-2xl font-bold text-sm hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all">Цуцлах</button>
                  <button type="submit" disabled={isSubmitting} className="flex-1 py-4 bg-primary text-white rounded-2xl font-bold text-sm hover:shadow-lg hover:shadow-primary/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                    {isSubmitting ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><KeyRound size={16} /> Солих</>}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Modal */}
      <AnimatePresence>
        {editingUser && (
          <div className="fixed inset-0 bg-zinc-900/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-zinc-100 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-zinc-100 bg-zinc-50/50 p-6 dark:border-zinc-800 dark:bg-zinc-950/50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                    <Edit3 size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-zinc-900 dark:text-white">Хэрэглэгч засах</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Мэдээллийг шинэчлэх</p>
                  </div>
                </div>
                <button
                  onClick={() => setEditingUser(null)}
                  className="p-2 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-xl text-zinc-400 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleUpdate} className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Овог</label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                      <input
                        type="text"
                        required
                        placeholder="Овог"
                        value={editingUser.lastName}
                        onChange={e => setEditingUser({ ...editingUser, lastName: e.target.value })}
                        className="w-full pl-12 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl focus:bg-white dark:focus:bg-zinc-800 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-sm font-bold text-zinc-900 dark:text-white appearance-none"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Нэр</label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                      <input
                        type="text"
                        required
                        placeholder="Нэр"
                        value={editingUser.firstName}
                        onChange={e => setEditingUser({ ...editingUser, firstName: e.target.value })}
                        className="w-full pl-12 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl focus:bg-white dark:focus:bg-zinc-800 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-sm font-bold text-zinc-900 dark:text-white appearance-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Утас</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                    <input
                      type="tel"
                      value={editingUser.phone}
                      onChange={e => setEditingUser({ ...editingUser, phone: e.target.value })}
                      className="w-full pl-12 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl focus:bg-white dark:focus:bg-zinc-800/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-sm font-bold text-zinc-900 dark:text-white appearance-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Имэйл хаяг</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                    <input
                      type="email"
                      required
                      value={editingUser.email}
                      onChange={e => setEditingUser({ ...editingUser, email: e.target.value })}
                      className="w-full pl-12 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl focus:bg-white dark:focus:bg-zinc-800/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-sm font-bold text-zinc-900 dark:text-white appearance-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Төрсөн огноо</label>
                  <div className="relative">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                    <input
                      type="date"
                      value={editingUser.birthDate || ''}
                      onChange={e => setEditingUser({ ...editingUser, birthDate: e.target.value })}
                      className="w-full pl-12 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl focus:bg-white dark:focus:bg-zinc-800/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-sm font-bold text-zinc-900 dark:text-white appearance-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Эрх</label>
                    <div className="relative">
                      <Shield className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                      <select
                        value={editingUser.role}
                        onChange={e => setEditingUser({ ...editingUser, role: e.target.value as any, ...(e.target.value !== 'worker' ? { teamId: undefined, teamName: undefined } : {}) })}
                        className="w-full pl-12 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl focus:bg-white dark:focus:bg-zinc-800/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-sm font-bold text-zinc-900 dark:text-white appearance-none"
                      >
                        <option value="worker">Ажилтан</option>
                        <option value="household">Айл</option>
                        {currentRole === 'admin' && <option value="admin">Админ</option>}
                        <option value="hr">Хүний нөөц</option>
                        <option value="accountant">Нягтлан</option>
                        <option value="relationship_manager">Харилцааны менежер</option>
                      </select>
                    </div>
                  </div>

                  {editingUser.role === 'worker' && (
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Төлөв</label>
                      <div className="relative">
                        <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                        <select
                          value={editingUser.availability || 'available'}
                          onChange={e => setEditingUser({ ...editingUser, availability: e.target.value as WorkerAvailability })}
                          className="w-full pl-12 pr-4 py-3.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl focus:bg-white dark:focus:bg-zinc-800/50 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none text-sm font-bold text-zinc-900 dark:text-white appearance-none"
                        >
                          <option value="available">Идэвхтэй</option>
                          <option value="on-leave">Амралттай</option>
                          <option value="busy">Завгүй</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                {editingUser.role === 'worker' && <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Баг</label>
                  <div className="relative"><Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} /><select value={editingUser.teamId || ''} onChange={e => { const team = teams.find(item => item.id === e.target.value); setEditingUser({ ...editingUser, teamId: e.target.value || undefined, teamName: team?.name }); }} className="w-full appearance-none rounded-2xl border border-zinc-100 bg-zinc-50 py-3.5 pl-12 pr-4 text-sm font-bold text-zinc-900 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"><option value="">Баг сонгохгүй</option>{teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}</select></div>
                </div>}

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="flex-1 py-4 bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-300 rounded-2xl font-bold text-sm hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all"
                  >
                    Цуцлах
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 py-4 bg-primary text-white rounded-2xl font-bold text-sm hover:shadow-lg hover:shadow-primary/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <CheckCircle2 size={18} />
                        Хадгалах
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirmUser && (
          <div className="fixed inset-0 bg-zinc-900/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-zinc-950 w-full max-w-sm rounded-3xl shadow-2xl transition-all border border-zinc-100 dark:border-zinc-800 overflow-hidden p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-50 dark:bg-red-500/10 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-6 transition-colors">
                <Trash2 size={32} />
              </div>
              <h3 className="text-xl font-black text-zinc-900 dark:text-white mb-2">Устгах уу?</h3>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-8">
                <span className="font-bold text-zinc-900 dark:text-zinc-200">{deleteConfirmUser.firstName} {deleteConfirmUser.lastName}</span> хэрэглэгчийг устгахдаа итгэлтэй байна уу? Энэ үйлдэл буцаагдахгүй бөгөөд холбоотой бүх өгөгдөл устана.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteConfirmUser(null)}
                  className="flex-1 py-4 bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-300 rounded-2xl font-bold text-sm hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all"
                >
                  Үгүй
                </button>
                <button
                  onClick={handleDelete}
                  disabled={isSubmitting}
                  className="flex-1 py-4 bg-red-500 text-white rounded-2xl font-bold text-sm hover:shadow-lg hover:shadow-red-500/30 transition-all disabled:opacity-50 flex items-center justify-center"
                >
                  {isSubmitting ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    'Тийм, устга'
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
