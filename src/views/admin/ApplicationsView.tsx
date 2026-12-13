import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Eye,
  Calendar,
  Clock,
  Phone,
  Mail,
  User,
  X,
  FileText,
  BadgeCheck,
  CheckCircle2,
  XCircle,
  UsersRound,
  Plus,
  Pencil,
  Trash2,
  Save
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Staff, UserProfile } from '../../types';
import { motion, AnimatePresence } from 'motion/react';
import { api } from '../../api';
import { ApplicationDialog, type ApplicationAction } from './ApplicationDialog';

interface Team { id: string; name: string; created_at: string; }

const pageSize = 30;
const editApplicationClass = 'inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800';
const destructiveApplicationClass = 'inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10';

const ApplicationActions = ({ staff, onAction }: { staff: Staff; onAction: (action: ApplicationAction) => void }) => {
  const approved = staff.status === 'active';
  const open = (event: React.MouseEvent, action: ApplicationAction) => {
    event.stopPropagation();
    onAction(action);
  };

  return (
    <>
      <button type="button" className={editApplicationClass} onClick={event => open(event, 'edit')}>
        <Pencil size={15} /> Засах
      </button>
      <button type="button" className={destructiveApplicationClass} onClick={event => open(event, approved ? 'cancel' : 'delete')}>
        {approved ? <><XCircle size={15} /> Цуцлах</> : <><Trash2 size={15} /> Устгах</>}
      </button>
    </>
  );
};

const DetailSection = ({ title, icon: Icon, children }: { title: string, icon: any, children: React.ReactNode }) => (
  <div className="bg-white dark:bg-zinc-900/50 rounded-[2rem] p-8 border border-zinc-100 dark:border-zinc-800 shadow-premium h-full transition-colors">
    <div className="flex items-center gap-3 mb-6">
      <div className="p-3 bg-zinc-50 dark:bg-zinc-800 rounded-2xl text-zinc-900 dark:text-white border border-zinc-100 dark:border-zinc-700 shadow-sm transition-colors">
        <Icon size={20} />
      </div>
      <h3 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-[0.2em]">{title}</h3>
    </div>
    <div className="space-y-6">
      {children}
    </div>
  </div>
);

const DetailItem = ({ label, value, icon: Icon, type = 'text' }: { label: string, value: any, icon?: any, type?: 'text' | 'boolean' }) => {
  if (value === undefined || value === null || value === '') return null;
  const displayValue = typeof value === 'string' && /(?:date|огноо|бүртгэсэн|шинэчилсэн|илгээсэн)/i.test(label)
    ? (() => {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('mn-MN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
      })()
    : value;

  return (
    <div className="min-w-0 rounded-2xl border border-zinc-100 bg-zinc-50/70 p-4 transition-colors group-hover:border-zinc-200 group-hover:bg-white dark:border-zinc-800 dark:bg-zinc-800/40 dark:group-hover:border-zinc-700 dark:group-hover:bg-zinc-800">
      <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-zinc-400 dark:text-zinc-500">{label}</p>
      <div className="flex min-w-0 items-center gap-2">
        {Icon && <Icon size={14} className="text-zinc-400 dark:text-zinc-500" />}
        {type === 'boolean' ? (
          <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider ${value ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-500/20' : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 border border-zinc-100 dark:border-zinc-700'}`}>
            {value ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
            {value ? 'Тийм' : 'Үгүй'}
          </div>
        ) : (
          <span className="break-words text-sm font-bold leading-6 tracking-tight text-zinc-900 dark:text-white">{displayValue}</span>
        )}
      </div>
    </div>
  );
};

export const ApplicationsView = () => {
  const { profile, staffs = [], totalStaffs = 0, fetchStaffs, fetchStaffById, confirmStaff, allUsers = [], fetchUsers } = useApp();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const applicationId = searchParams.get('application');
  const [detail, setDetail] = useState<{ id: string; staff: Staff | null }>();
  const currentDetail = detail?.id === applicationId ? detail : undefined;
  const selectedStaff = currentDetail?.staff;
  const activeTab = searchParams.get('status') === 'active' ? 'active' : 'pending';
  const [applicationAction, setApplicationAction] = useState<{ action: ApplicationAction; staff: Staff } | null>(null);
  const [cancellationMessage, setCancellationMessage] = useState('');
  const canChange = (staff: Staff) => staff.status === activeTab && (activeTab === 'active' || !staff.join_user_id);
  const [showTeamsModal, setShowTeamsModal] = useState(false);
  const [teams, setTeams] = useState<Team[]>([]);
  const [teamName, setTeamName] = useState('');
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [teamBusy, setTeamBusy] = useState(false);
  const [teamError, setTeamError] = useState('');
  const [teamCounts, setTeamCounts] = useState<Record<string, number>>({});
  const [assigningUser, setAssigningUser] = useState<string | null>(null);
  const [userTeamIds, setUserTeamIds] = useState<Record<string, string>>({});
  const [confirmTeamId, setConfirmTeamId] = useState('');

  // Confirmation/Registration Modal State
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [confirmFormData, setConfirmFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    password: 'Happy2015',
    birth_date: ''
  });

  useEffect(() => {
    fetchStaffs(currentPage, activeTab);
  }, [currentPage, activeTab, fetchStaffs]);

  useEffect(() => {
    if (!applicationId) {
      setDetail(undefined);
      return;
    }
    let current = true;
    fetchStaffById(applicationId).then(staff => {
      if (current) setDetail({ id: applicationId, staff });
    });
    return () => { current = false; };
  }, [applicationId, fetchStaffById]);

  const closeDetail = useCallback(() => {
    setSearchParams(params => {
      const next = new URLSearchParams(params);
      next.delete('application');
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const loadTeams = async () => {
    const result = await api.get<Team[]>('/api/teams');
    setTeams(result);
    return result;
  };
  useEffect(() => { loadTeams().catch(() => {}); }, []);
  useEffect(() => {
    const members = (allUsers as UserProfile[]).filter(user => user.role === 'worker');
    const counts: Record<string, number> = {};
    const assigned: Record<string, string> = {};
    members.forEach(user => {
      if (user.teamId) { counts[user.teamId] = (counts[user.teamId] || 0) + 1; assigned[user.uid] = user.teamId; }
    });
    setTeamCounts(counts);
    setUserTeamIds(assigned);
  }, [allUsers]);

  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (showConfirmModal) {
          setShowConfirmModal(false);
        } else if (applicationId) {
          closeDetail();
        } else if (showTeamsModal) {
          setShowTeamsModal(false);
        }
      }
    };
    if (applicationId || showConfirmModal || showTeamsModal) {
      window.addEventListener('keydown', handleEsc);
    }
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [applicationId, closeDetail, showConfirmModal, showTeamsModal]);

  const saveTeam = async (event: React.FormEvent) => {
    event.preventDefault();
    setTeamError('');
    setTeamBusy(true);
    try {
      if (editingTeam) await api.patch(`/api/teams/${editingTeam.id}`, { name: teamName });
      else await api.post('/api/teams', { name: teamName });
      await loadTeams();
      setTeamName(''); setEditingTeam(null);
    } catch (error) {
      setTeamError(error instanceof Error ? error.message : 'Баг хадгалахад алдаа гарлаа.');
    } finally { setTeamBusy(false); }
  };

  const removeTeam = async (team: Team) => {
    if ((teamCounts[team.id] || 0) > 0) return;
    setTeamError(''); setTeamBusy(true);
    try { await api.delete(`/api/teams/${team.id}`); await loadTeams(); }
    catch (error) { setTeamError(error instanceof Error ? error.message : 'Баг устгахад алдаа гарлаа.'); }
    finally { setTeamBusy(false); }
  };

  const changeUserTeam = async (userId: string, teamId: string) => {
    setAssigningUser(userId); setTeamError('');
    try {
      await api.patch(`/api/users/${userId}/team`, { teamId: teamId || null });
      await fetchUsers();
    } catch (error) { setTeamError(error instanceof Error ? error.message : 'Ажилтны багийг шинэчилж чадсангүй.'); }
    finally { setAssigningUser(null); }
  };

  const handleTabChange = (tab: 'pending' | 'active') => {
    const params = new URLSearchParams(searchParams);
    params.set('status', tab);
    setSearchParams(params, { replace: true });
    setCurrentPage(1);
    setSearchTerm('');
    setCancellationMessage('');
  };

  const handleViewDetail = (id: string) => {
    setSearchParams(params => {
      const next = new URLSearchParams(params);
      next.set('application', id);
      return next;
    }, { replace: true });
  };

  const refreshApplications = async () => {
    const total = await fetchStaffs(currentPage, activeTab);
    if (total !== undefined) {
      const lastPage = Math.max(1, Math.ceil(total / pageSize));
      setCurrentPage(page => page === currentPage ? Math.min(page, lastPage) : page);
    }
  };

  const handleApplicationSaved = (staff: Staff) => {
    setDetail(current => current?.id === staff.id ? { id: staff.id, staff } : current);
    if (staff.status === 'cancelled') setCancellationMessage('Анкет цуцлагдлаа.');
    void refreshApplications();
  };

  const handleApplicationDeleted = (id: string) => {
    if (applicationId === id) closeDetail();
    void refreshApplications();
  };

  const openApplicationAction = (staff: Staff, action: ApplicationAction) => {
    setCancellationMessage('');
    setApplicationAction({ action, staff });
  };

  const handleOpenConfirm = () => {
    if (!selectedStaff) return;
    setConfirmFormData({
      first_name: selectedStaff.first_name || '',
      last_name: selectedStaff.last_name || '',
      phone: selectedStaff.phone || '',
      email: selectedStaff.email || '',
      password: 'Happy2015',
      birth_date: ''
    });
    setConfirmTeamId('');
    setShowConfirmModal(true);
  };

  const handleConfirmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaff) return;
    if (!selectedStaff) return;
    setIsConfirming(true);
    try {
      await confirmStaff(selectedStaff.id, { ...confirmFormData, team_id: confirmTeamId || null });
      setShowConfirmModal(false);
      closeDetail();
      fetchStaffs(currentPage, activeTab);
    } catch (err) {
      // Error is handled by context
    } finally {
      setIsConfirming(false);
    }
  };

  const filteredStaffs = (staffs || []).filter(s =>
    `${s.first_name || ''} ${s.last_name || ''} ${s.ovog || ''}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.phone?.includes(searchTerm)
  );

  const totalPages = Math.ceil(totalStaffs / pageSize);

  return (
    <div className="min-h-screen">
      {applicationId && !selectedStaff && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-zinc-200 px-4 py-3 text-sm dark:border-zinc-800">
          <p role="status">{currentDetail ? 'Анкетыг нээж чадсангүй.' : 'Анкет ачаалж байна…'}</p>
          <button type="button" onClick={closeDetail} className="font-bold text-primary">Хаах</button>
        </div>
      )}
      {/* Header section */}
      <div className="mb-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-4xl font-black text-zinc-900 dark:text-white tracking-tight mb-2">Ирсэн анкет</h1>
            <p className="text-zinc-500 dark:text-zinc-400 font-medium">Нийт {totalStaffs} анкет {activeTab === 'active' ? 'батлагдсан' : 'хүлээгдэж'} байна.</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative group flex-1 md:w-80">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-zinc-900 dark:group-focus-within:text-white transition-colors" size={18} />
              <input
                type="text"
                placeholder="Нэр, имэйл, утасны дугаараар хайх..."
                className="w-full pl-12 pr-6 py-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl focus:outline-none focus:ring-4 focus:ring-zinc-100 dark:focus:ring-zinc-800 transition-all font-medium text-sm text-zinc-900 dark:text-white shadow-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-8 flex items-center gap-2 bg-zinc-100 dark:bg-zinc-800 p-1.5 rounded-2xl w-fit transition-colors">
        <button
          onClick={() => handleTabChange('pending')}
          className={`relative px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all duration-300 flex items-center gap-2 ${activeTab === 'pending'
            ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-lg shadow-zinc-200/50 dark:shadow-none'
            : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300'
            }`}
        >
          <Clock size={14} />
          Батлагдаагүй
          {activeTab === 'pending' && (
            <motion.div
              layoutId="tab-badge"
              className="ml-1 px-2 py-0.5 bg-primary/10 text-primary rounded-lg text-[10px] font-black"
            >
              {totalStaffs}
            </motion.div>
          )}
        </button>
        <button
          onClick={() => handleTabChange('active')}
          className={`relative px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all duration-300 flex items-center gap-2 ${activeTab === 'active'
            ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-lg shadow-zinc-200/50 dark:shadow-none'
            : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300'
            }`}
        >
          <BadgeCheck size={14} />
          Батлагдсан
          {activeTab === 'active' && (
            <motion.div
              layoutId="tab-badge"
              className="ml-1 px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-black"
            >
              {totalStaffs}
            </motion.div>
          )}
        </button>
      </div>

      {cancellationMessage && <p role="status" className="mb-4 text-sm font-bold text-zinc-600 dark:text-zinc-300">{cancellationMessage}</p>}

      {/* List section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredStaffs.map((staff, idx) => (
            <motion.div
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: idx * 0.05 }}
              key={staff.id}
              className="group bg-white dark:bg-zinc-900/50 rounded-[2.5rem] p-8 border border-zinc-100 dark:border-zinc-800 shadow-premium hover:shadow-premium-hover transition-all duration-500 cursor-pointer relative overflow-hidden"
              onClick={() => handleViewDetail(staff.id)}
            >
              {/* Profile header style */}
              <div className="flex items-start justify-between mb-8">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-zinc-900 dark:bg-zinc-800 flex items-center justify-center text-white overflow-hidden shadow-lg group-hover:scale-110 transition-transform duration-500 border border-zinc-100 dark:border-zinc-700">
                    <User size={30} strokeWidth={1.5} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-zinc-900 dark:text-white tracking-tight group-hover:text-primary transition-colors">{staff.last_name} {staff.first_name}</h3>
                    <p className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.2em] truncate">{staff.last_name}</p>
                  </div>
                </div>
                <div className="p-3 bg-zinc-50 dark:bg-zinc-800 rounded-2xl text-zinc-400 dark:text-zinc-500 group-hover:bg-primary/10 group-hover:text-primary transition-all duration-500 border border-zinc-100 dark:border-zinc-700">
                  <Eye size={20} />
                </div>
              </div>

              <div className="space-y-4 mb-8">
                <div className="flex items-center gap-3 text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
                  <div className="w-8 h-8 rounded-xl bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors border border-zinc-100/50 dark:border-zinc-700/50">
                    <Mail size={14} />
                  </div>
                  <span className="text-xs font-bold truncate max-w-[200px]">{staff.email}</span>
                </div>
                <div className="flex items-center gap-3 text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
                  <div className="w-8 h-8 rounded-xl bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors border border-zinc-100/50 dark:border-zinc-700/50">
                    <Phone size={14} />
                  </div>
                  <span className="text-xs font-bold">{staff.phone}</span>
                </div>
                <div className="flex items-center gap-3 text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
                  <div className="w-8 h-8 rounded-xl bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors border border-zinc-100/50 dark:border-zinc-700/50">
                    <Calendar size={14} />
                  </div>
                  <span className="text-xs font-bold">Бүртгүүлсэн: {staff.created_at}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-6 border-t border-zinc-50 dark:border-zinc-800 transition-colors">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${staff.status === 'active' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : staff.status === 'new' ? 'bg-primary' : 'bg-zinc-300 dark:bg-zinc-700'}`} />
                  <span className={`text-[10px] font-black uppercase tracking-widest ${staff.status === 'active' ? 'text-emerald-600' : 'text-zinc-400 dark:text-zinc-500'}`}>
                    {staff.status === 'active' ? 'Батлагдсан' : staff.status === 'new' ? 'Шинэ' : 'Үзсэн'}
                  </span>
                </div>
                <div className="text-[10px] font-black text-zinc-300 dark:text-zinc-600 uppercase tracking-widest flex items-center gap-1.5">
                  {staff.status === 'active' && <BadgeCheck size={12} className="text-emerald-500" />}
                  {staff.choseWork || 'Анкет'}
                </div>
              </div>

              {canChange(staff) && (
                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  <ApplicationActions staff={staff} onAction={action => openApplicationAction(staff, action)} />
                </div>
              )}

              {/* Shimmer effect on hover */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-700">
                <div className="shimmer h-full w-full" />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-12 flex items-center justify-center gap-4">
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(p => p - 1)}
            className="px-6 py-4 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm active:scale-95 flex items-center gap-2 font-black text-xs uppercase tracking-widest"
          >
            <ChevronLeft size={16} />
            Өмнөх
          </button>

          <div className="hidden md:flex items-center gap-2">
            {/* Pagination Logic */}
            {(() => {
              const pages = [];
              const showEllipsis = totalPages > 7;

              if (!showEllipsis) {
                for (let i = 1; i <= totalPages; i++) pages.push(i);
              } else {
                // Always show first page
                pages.push(1);

                if (currentPage > 3) pages.push('ellipsis1');

                const start = Math.max(2, currentPage - 1);
                const end = Math.min(totalPages - 1, currentPage + 1);

                for (let i = start; i <= end; i++) {
                  if (!pages.includes(i)) pages.push(i);
                }

                if (currentPage < totalPages - 2) pages.push('ellipsis2');

                // Always show last page
                if (!pages.includes(totalPages)) pages.push(totalPages);
              }

              return pages.map((p, i) => {
                if (typeof p === 'string') {
                  return <span key={p} className="w-12 text-center text-zinc-300 font-black">...</span>;
                }
                return (
                  <button
                    key={p}
                    onClick={() => setCurrentPage(p)}
                    className={`w-12 h-12 rounded-2xl font-black text-sm transition-all ${currentPage === p ? 'bg-zinc-900 dark:bg-primary text-white shadow-lg' : 'bg-white dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700'}`}
                  >
                    {p}
                  </button>
                );
              });
            })()}
          </div>

          <div className="md:hidden px-4 font-black text-sm text-zinc-400">
            {currentPage} / {totalPages}
          </div>

          <button
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(p => p + 1)}
            className="px-6 py-4 bg-white border border-zinc-200 rounded-2xl text-zinc-500 hover:text-zinc-900 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm active:scale-95 flex items-center gap-2 font-black text-xs uppercase tracking-widest"
          >
            Дараах
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* Detail View Modal */}
      <AnimatePresence>
        {selectedStaff && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-10 pointer-events-none">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-xl pointer-events-auto"
              onClick={closeDetail}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="application-detail-title"
              initial={{ opacity: 0, scale: 0.95, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 30 }}
              className="relative flex h-full max-h-[min(90vh,900px)] w-full max-w-5xl flex-col overflow-hidden rounded-[2rem] border border-zinc-100 bg-zinc-50 shadow-2xl pointer-events-auto dark:border-zinc-800 dark:bg-zinc-950 sm:rounded-[2.5rem]"
            >
              {/* Modal Header */}
              <div className="flex shrink-0 items-center justify-between border-b border-zinc-100 bg-white px-5 py-5 dark:border-zinc-800 dark:bg-zinc-900 sm:px-8 sm:py-6">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-zinc-900 dark:bg-zinc-800 flex items-center justify-center text-white overflow-hidden shadow-lg border border-zinc-100/10 transition-colors">
                    <User size={28} strokeWidth={1.5} />
                  </div>
                  <div>
                    <h2 id="application-detail-title" className="text-lg font-black tracking-tight text-zinc-900 dark:text-white sm:text-xl">{selectedStaff.last_name} {selectedStaff.first_name}</h2>
                    <p className="mt-1 text-[10px] font-black uppercase tracking-[0.2em] text-primary">Анкет харах</p>
                  </div>
                </div>
                <button
                  aria-label="Анкет хаах"
                  onClick={closeDetail}
                  className="p-3 bg-zinc-50 dark:bg-zinc-800 rounded-2xl text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-all active:scale-90 border border-zinc-100 dark:border-zinc-700"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="custom-scrollbar flex-1 overflow-y-auto p-5 sm:p-8">
                <div className="mx-auto max-w-4xl">
                  <DetailSection title="Анкетын мэдээлэл" icon={User}>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      <DetailItem label="Овог" value={selectedStaff.last_name} />
                      <DetailItem label="Нэр" value={selectedStaff.first_name} />
                      <DetailItem label="Имэйл" value={selectedStaff.email} icon={Mail} />
                      <DetailItem label="Утас" value={selectedStaff.phone} icon={Phone} />
                      <DetailItem label="Сонгосон ажил" value={selectedStaff.choseWork} />
                      <DetailItem label="Ажлын нөхцөл" value={selectedStaff.choseWorkCondition} />
                      <DetailItem label="Хугацаа" value={selectedStaff.howLong} />
                      <DetailItem label="Анкет илгээсэн" value={selectedStaff.applicationDate} />
                      <DetailItem label="Төлөв" value={selectedStaff.status === 'cancelled' ? 'Цуцлагдсан' : selectedStaff.status} />
                      <DetailItem label="Бүртгэсэн" value={selectedStaff.created_at} />
                      <DetailItem label="Шинэчилсэн" value={selectedStaff.updated_at} />
                      <DetailItem label="Холбогдсон хэрэглэгч" value={selectedStaff.join_user_id} />
                    </div>
                  </DetailSection>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-zinc-100 bg-white px-5 py-4 dark:border-zinc-800 dark:bg-zinc-900 sm:flex-row sm:justify-end sm:px-8 sm:py-5">
                {(selectedStaff.status === 'active' || canChange(selectedStaff)) && (
                  <div className="flex flex-wrap justify-center gap-2 sm:mr-auto">
                    <ApplicationActions staff={selectedStaff} onAction={action => openApplicationAction(selectedStaff, action)} />
                  </div>
                )}
                {selectedStaff.status !== 'active' && selectedStaff.status !== 'cancelled' && (
                  <button
                    onClick={handleOpenConfirm}
                    className="flex items-center justify-center gap-2 rounded-2xl bg-primary px-8 py-4 text-sm font-black text-white shadow-lg shadow-primary/20 transition-all hover:bg-primary-hover active:scale-95"
                  >
                    <BadgeCheck size={18} />
                    БАТЛАХ
                  </button>
                )}
                <button
                  onClick={closeDetail}
                  className="rounded-2xl border border-zinc-100/10 bg-zinc-900 px-8 py-4 text-sm font-black text-white shadow-lg transition-all hover:bg-zinc-800 active:scale-95 dark:bg-zinc-800 dark:hover:bg-zinc-700"
                >
                  ХААХ
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {applicationAction && (
        <ApplicationDialog
          {...applicationAction}
          onClose={() => setApplicationAction(null)}
          onSaved={handleApplicationSaved}
          onDeleted={() => handleApplicationDeleted(applicationAction.staff.id)}
        />
      )}

      {/* Confirmation/Registration Modal */}
      <AnimatePresence>
        {showConfirmModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-zinc-900/40 backdrop-blur-md pointer-events-auto"
              onClick={() => !isConfirming && setShowConfirmModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col bg-white dark:bg-zinc-950 rounded-[2.5rem] shadow-2xl overflow-hidden pointer-events-auto border border-zinc-100 dark:border-zinc-800 transition-all"
            >
              <div className="shrink-0 p-6 sm:p-8 bg-primary text-white relative overflow-hidden">
                <div className="relative z-10 flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-black mb-1 tracking-tight">Шинэ ажилтан бүртгэх</h3>
                    <p className="text-white/70 text-xs font-medium uppercase tracking-wider">Ажилтны мэдээллийг хянан баталгаажуулна уу.</p>
                  </div>
                  <button
                    onClick={() => setShowConfirmModal(false)}
                    className="p-2 hover:bg-white/10 rounded-xl transition-all"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              <form onSubmit={handleConfirmSubmit} className="min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-8 space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-2">Овог</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={confirmFormData.last_name}
                        onChange={(e) => setConfirmFormData({ ...confirmFormData, last_name: e.target.value })}
                        className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl p-4 font-bold text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all pl-10 outline-none"
                      />
                      <User size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-300" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-2">Нэр</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={confirmFormData.first_name}
                        onChange={(e) => setConfirmFormData({ ...confirmFormData, first_name: e.target.value })}
                        className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl p-4 font-bold text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all pl-10 outline-none"
                      />
                      <User size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-300" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-2">Утас</label>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      value={confirmFormData.phone}
                      onChange={(e) => setConfirmFormData({ ...confirmFormData, phone: e.target.value })}
                      className="w-full bg-zinc-50 border border-zinc-100 rounded-xl p-4 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all pl-10"
                    />
                    <Phone size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-300" />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-2">Имэйл (утас оруулсан бол заавал биш)</label>
                  <div className="relative">
                    <input
                      type="email"
                      value={confirmFormData.email}
                      onChange={(e) => setConfirmFormData({ ...confirmFormData, email: e.target.value })}
                      className="w-full bg-zinc-50 border border-zinc-100 rounded-xl p-4 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all pl-10"
                    />
                    <Mail size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-300" />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-[10px] font-black uppercase tracking-widest text-zinc-400">Төрсөн огноо</label>
                  <input
                    type="date"
                    required
                    value={confirmFormData.birth_date}
                    max={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => setConfirmFormData({ ...confirmFormData, birth_date: e.target.value })}
                    className="w-full rounded-xl border border-zinc-100 bg-zinc-50 p-4 text-sm font-bold text-zinc-900 outline-none transition-all focus:ring-2 focus:ring-primary/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-2">Нууц үг (6+ тэмдэгт)</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmFormData.password}
                    onChange={(e) => setConfirmFormData({ ...confirmFormData, password: e.target.value })}
                    className="w-full bg-zinc-50 border border-zinc-100 rounded-xl p-4 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                    placeholder="••••••••"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-2">Баг</label>
                  <select value={confirmTeamId} onChange={event => setConfirmTeamId(event.target.value)} className="w-full rounded-xl border border-zinc-100 bg-zinc-50 p-4 text-sm font-bold text-zinc-900 outline-none transition-all focus:ring-2 focus:ring-primary/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white">
                    <option value="">Баг сонгохгүй</option>
                    {teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
                  </select>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowConfirmModal(false)}
                    className="flex-1 py-4 font-black text-zinc-400 dark:text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-xl transition-all uppercase text-xs tracking-widest"
                  >
                    Цуцлах
                  </button>
                  <button
                    type="submit"
                    disabled={isConfirming}
                    className="flex-1 bg-primary text-white font-black py-4 rounded-xl hover:bg-primary-hover transition-all shadow-xl shadow-primary/20 uppercase text-xs tracking-widest flex items-center justify-center gap-2"
                  >
                    {isConfirming ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <BadgeCheck size={16} />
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
    </div>
  );
};
