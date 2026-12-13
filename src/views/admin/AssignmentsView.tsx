import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Briefcase,
  CheckCircle2,
  Home,
  Link2,
  Plus,
  Unlink,
  UserRound,
  Users,
  X,
  Search,
  History,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Link } from 'react-router-dom';
import { RatingEmailSummary } from './RatingEmailSummary';
import { api } from '../../api';
import type { UserProfile } from '../../types';

type AssignmentDetails = { applicationId?: string; orderId?: string; address?: string; secondPhone?: string };

const assignmentSelectClassName = 'h-11 w-full appearance-none rounded-xl border border-zinc-200 bg-white pl-10 pr-9 text-base font-medium text-zinc-900 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-zinc-50 disabled:text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:disabled:bg-zinc-950/40 dark:disabled:text-zinc-400 @sm:text-sm';

function phoneHref(phone: string) {
  return `tel:${phone.replace(/[\s().-]/g, '')}`;
}

function DetailPhoneLink({ phone }: { phone: string }) {
  return (
    <a href={phoneHref(phone)} aria-label={`${phone} руу залгах`}
      className="rounded underline underline-offset-2 hover:text-primary focus-visible:outline-primary">
      {phone}
    </a>
  );
}

function personMatchesQuery(query: string) {
  const words = query.trim().toLocaleLowerCase().split(/\s+/);
  const digits = query.replace(/\D/g, '');
  const phoneQuery = digits && /^[+\d\s()-]+$/.test(query);
  return (user: UserProfile) => {
    if (phoneQuery) return (user.phone || '').replace(/\D/g, '').includes(digits);
    const name = [user.name, user.firstName, user.lastName].join(' ').toLocaleLowerCase();
    return words.every(word => name.includes(word));
  };
}

function AssignmentPicker({ id, value, users, onChange, disabled, description }: {
  id: string;
  value: string;
  users: UserProfile[];
  onChange: (id: string) => void;
  disabled?: boolean;
  description?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const selected = users.find(user => user.uid === value);
  const matches = users.filter(personMatchesQuery(query));
  const active = matches[index];
  const listId = id + '-options';
  const choose = (user: UserProfile) => {
    onChange(user.uid);
    setOpen(false);
    setQuery('');
    setIndex(0);
  };
  const show = () => {
    if (!open) {
      setQuery('');
      setIndex(0);
      setOpen(true);
    }
  };

  return (
    <>
      <input
        id={id} role="combobox" autoComplete="off" aria-autocomplete="list"
        aria-expanded={open} aria-controls={listId} aria-describedby={description}
        aria-activedescendant={open && active ? id + '-' + active.uid : undefined}
        disabled={disabled} value={open ? query : selected?.name || ''}
        placeholder={disabled ? 'Ажилтан сонгоно уу' : 'Нэр, овог, утсаар хайх'}
        className={assignmentSelectClassName}
        onFocus={show} onClick={show} onBlur={() => setOpen(false)}
        onChange={event => { setQuery(event.target.value); setIndex(0); setOpen(true); }}
        onKeyDown={event => {
          if (event.key === 'Escape') setOpen(false);
          if (event.key === 'Enter' && open && active) {
            event.preventDefault();
            choose(active);
          }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            show();
            const next = open ? Math.max(0, Math.min(matches.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1))) : 0;
            setIndex(next);
            document.getElementById(id + '-' + matches[next]?.uid)?.scrollIntoView({ block: 'nearest' });
          }
        }}
      />
      {open && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-xl border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
          <ul id={listId} role="listbox" aria-labelledby={id + '-label'}>
            {matches.map((user, position) => (
              <li key={user.uid} id={id + '-' + user.uid} role="option" aria-selected={user.uid === value}
                onMouseDown={event => event.preventDefault()} onClick={() => choose(user)}
                className={`cursor-pointer rounded-lg px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 ${position === index ? 'bg-zinc-100 dark:bg-zinc-800' : ''}`}>
                <span className="block font-medium text-zinc-900 dark:text-white">{user.name}</span>
                {user.phone && <span className="block text-xs text-zinc-600 dark:text-zinc-400">{user.phone}</span>}
              </li>
            ))}
          </ul>
          {!matches.length && <p role="status" className="px-3 py-2 text-sm text-zinc-500">Тохирох хүн олдсонгүй.</p>}
        </div>
      )}
    </>
  );
}

export const AssignmentsView = () => {
  const {
    profile,
    allUsers,
    assignments,
    assignForm,
    setAssignForm,
    createAssignment,
    updateAssignmentStatus,
    setError,
    fetchUsers,
    fetchAssignments,
  } = useApp();
  const [updatingAssignmentId, setUpdatingAssignmentId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ type: 'worker' | 'household'; id: string } | null>(null);
  const detailDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = detailDialog.current;
    if (!detail || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [detail]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'ended'>('all');
  const [assignmentDetails, setAssignmentDetails] = useState<AssignmentDetails | null>(null);

  useEffect(() => {
    if (!profile) return;
    fetchUsers();
    fetchAssignments();
  }, [profile, fetchUsers, fetchAssignments]);

  const handleAssignmentStatus = async (id: string, action: 'end' | 'restore') => {
    setUpdatingAssignmentId(id);
    setError(null);
    try {
      await updateAssignmentStatus(id, action);
    } catch (error) {
      const message = action === 'restore' ? 'Холболт сэргээхэд алдаа гарлаа.' : 'Холболт салгахад алдаа гарлаа.';
      setError(error instanceof Error ? error.message : message);
    } finally {
      setUpdatingAssignmentId(null);
    }
  };

  const activeAssignments = assignments.filter(assignment => !assignment.endedAt);
  const assignedHouseholdIds = new Set(activeAssignments.map(assignment => assignment.householdId));
  const workerAssignments = activeAssignments.filter(assignment => assignment.workerId === assignForm.workerId);
  const availableWorkers = allUsers.filter(worker => {
    if (worker.role !== 'worker') return false;
    const count = activeAssignments.filter(assignment => assignment.workerId === worker.uid).length;
    return worker.uid === assignForm.workerId || count < 2;
  });
  const availableHouseholds = allUsers.filter(household => household.role === 'household' && (
    !assignedHouseholdIds.has(household.uid) || household.uid === assignForm.householdId
  ));
  const canCreateAssignment = Boolean(assignForm.workerId && assignForm.householdId && workerAssignments.length < 2);
  const query = search.trim().toLocaleLowerCase();
  const usersById = new Map<string, UserProfile>(allUsers.map(user => [user.uid, user] as const));
  const matchingUserIds = new Set(query ? allUsers.filter(personMatchesQuery(query)).map(user => user.uid) : []);
  const filteredAssignments = assignments.filter(assignment => {
    const matchesQuery = !query || matchingUserIds.has(assignment.workerId) || matchingUserIds.has(assignment.householdId)
      || `${assignment.workerName} ${assignment.householdName}`.toLocaleLowerCase().includes(query);
    const matchesStatus = statusFilter === 'all' || (statusFilter === 'active' ? !assignment.endedAt : Boolean(assignment.endedAt));
    return matchesQuery && matchesStatus;
  });
  const detailUser = detail ? allUsers.find(user => user.uid === detail.id) : null;
  const detailHistory = detail ? assignments.filter(item => detail.type === 'worker' ? item.workerId === detail.id : item.householdId === detail.id) : [];

  useEffect(() => {
    setAssignmentDetails(null);
    if (!detail) return;
    let cancelled = false;
    api.get<AssignmentDetails>(`/api/users/${encodeURIComponent(detail.id)}/assignment-details`)
      .then(result => { if (!cancelled) setAssignmentDetails(result); })
      .catch(() => { if (!cancelled) setAssignmentDetails(null); });
    return () => { cancelled = true; };
  }, [detail]);

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-7 pb-20">
      <section aria-labelledby="assignment-title" className="@container rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col gap-5 p-4 @sm:p-5 @4xl:flex-row @4xl:items-center @4xl:justify-between">
          <div>
            <h2 id="assignment-title" className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">Ажилтан холбох</h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Нэг ажилтанд хоёр хүртэлх айл холбох боломжтой.</p>
          </div>
          <dl className="grid grid-cols-3 divide-x divide-zinc-200 rounded-xl bg-zinc-50 py-3 dark:divide-zinc-700 dark:bg-zinc-800/60">
            {[
              { label: 'Идэвхтэй', value: activeAssignments.length, icon: Link2, color: 'text-rose-700 dark:text-rose-300' },
              { label: 'Сул ажилтан', value: availableWorkers.length, icon: Briefcase, color: 'text-emerald-700 dark:text-emerald-300' },
              { label: 'Сул айл', value: availableHouseholds.length, icon: Home, color: 'text-blue-700 dark:text-blue-300' },
            ].map(stat => (
              <div key={stat.label} className="flex min-w-0 flex-col gap-1 px-2.5 @sm:px-4">
                <dt className="text-xs font-medium text-zinc-600 dark:text-zinc-300">{stat.label}</dt>
                <dd className="order-first flex items-center gap-1.5 text-xl font-bold tabular-nums text-zinc-900 dark:text-white">
                  <stat.icon size={15} aria-hidden="true" className={stat.color} />
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <RatingEmailSummary />
      </section>

      <div className="grid gap-6 2xl:grid-cols-[minmax(340px,390px)_minmax(0,1fr)] items-start">
        <section aria-labelledby="new-assignment-title" className="@container min-w-0 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 2xl:sticky 2xl:top-6">
          <div className="flex items-center gap-3 border-b border-zinc-200 bg-zinc-50 rounded-t-2xl px-4 py-3.5 dark:border-zinc-800 dark:bg-zinc-950/40 @sm:px-5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300">
              <Plus size={19} aria-hidden="true" />
            </span>
            <h3 id="new-assignment-title" className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white">
              Шинэ холболт
            </h3>
          </div>

          <div className="grid gap-4 p-4 @sm:p-5 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] @2xl:items-start">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-x-2">
                <label id="assignment-worker-label" htmlFor="assignment-worker" className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                  Ажилтан
                </label>
                {assignForm.workerId && (
                  <span id="assignment-worker-count" className="text-xs font-medium tabular-nums text-zinc-600 dark:text-zinc-400">
                    {workerAssignments.length}/2 айл
                  </span>
                )}
              </div>
              <div className="relative">
                <UserRound size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-emerald-700 dark:text-emerald-300" />
                <AssignmentPicker
                  id="assignment-worker" value={assignForm.workerId} users={availableWorkers}
                  description={assignForm.workerId ? 'assignment-worker-count' : undefined}
                  onChange={workerId => setAssignForm({ workerId, householdId: '' })}
                />
                <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400" />
              </div>
              {availableWorkers.length === 0 && <p className="text-xs text-zinc-600 dark:text-zinc-400">Холбох боломжтой ажилтан алга.</p>}
            </div>

            <div className="min-w-0 space-y-2">
              <label id="assignment-household-label" htmlFor="assignment-household" className="block text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                Айл
              </label>
              <div className="relative">
                <Home size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-blue-700 dark:text-blue-300" />
                <AssignmentPicker
                  id="assignment-household" value={assignForm.householdId} users={availableHouseholds}
                  disabled={!assignForm.workerId || workerAssignments.length >= 2}
                  onChange={householdId => setAssignForm({ ...assignForm, householdId })}
                />
                <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400" />
              </div>
              {availableHouseholds.length === 0 && <p className="text-xs text-zinc-600 dark:text-zinc-400">Холбох боломжтой айл алга.</p>}
              {assignForm.workerId && workerAssignments.length >= 2 && <p className="text-xs text-zinc-600 dark:text-zinc-400">Энэ ажилтан хоёр айлтай холбогдсон байна.</p>}
            </div>

            <button
              type="button"
              onClick={createAssignment}
              disabled={!canCreateAssignment}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-500 dark:bg-rose-400 dark:text-zinc-950 dark:hover:bg-rose-300 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-400 @2xl:mt-7"
            >
              <CheckCircle2 size={17} aria-hidden="true" />
              Холбох
            </button>
          </div>
        </section>

        <section aria-labelledby="assignment-list-title" className="@container min-w-0 space-y-4">
          <div>
            <h3 id="assignment-list-title" className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
              Холбогдсон жагсаалт
            </h3>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {activeAssignments.length} идэвхтэй · Нийт {assignments.length} холболт
            </p>
          </div>

          <div className="flex flex-col gap-2 @sm:flex-row">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Ажилтан, айлын нэр, овог, утсаар хайх</span>
              <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400" />
              <input
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Ажилтан, айлын нэр, овог, утсаар хайх"
                className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-primary dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-400"
              />
            </label>
            <select
              value={statusFilter}
              onChange={event => setStatusFilter(event.target.value as typeof statusFilter)}
              aria-label="Холболтын төлөв"
              className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm font-medium text-zinc-700 focus-visible:outline-2 focus-visible:outline-primary dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <option value="all">Бүх төлөв</option>
              <option value="active">Идэвхтэй</option>
              <option value="ended">Салсан</option>
            </select>
          </div>

          {filteredAssignments.length > 0 ? (
            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <div aria-hidden="true" className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7rem_8.5rem] gap-4 border-b border-zinc-200 bg-zinc-50 px-5 py-3 text-xs font-semibold text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-zinc-400 @3xl:grid">
                <span>Ажилтан</span>
                <span>Айл</span>
                <span>Төлөв</span>
                <span className="text-right">Үйлдэл</span>
              </div>

              <ul role="list" className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {filteredAssignments.map(assignment => {
                  const workerPhone = usersById.get(assignment.workerId)?.phone?.trim();
                  const household = usersById.get(assignment.householdId);
                  const householdPhone = household?.phone?.trim();
                  const secondPhone = household?.secondPhone?.trim();
                  const isEnded = Boolean(assignment.endedAt);
                  const ActionIcon = isEnded ? Link2 : Unlink;
                  const actionLabel = isEnded ? 'Холбох' : 'Холболт салгах';
                  const pendingLabel = isEnded ? 'Сэргээж байна…' : 'Салгаж байна…';

                  return (
                    <li
                      key={assignment.id}
                      className="grid gap-3 px-4 py-3 transition-colors hover:bg-zinc-50/70 focus-within:bg-zinc-50/70 dark:hover:bg-zinc-800/40 dark:focus-within:bg-zinc-800/40 @sm:grid-cols-2 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7rem_8.5rem] @3xl:items-center @3xl:gap-4 @3xl:px-5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                          <UserRound size={17} aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs text-zinc-600 dark:text-zinc-400 @3xl:hidden">Ажилтан</span>
                          <button
                            type="button"
                            aria-label={`Ажилтан: ${assignment.workerName}`}
                            onClick={() => setDetail({ type: 'worker', id: assignment.workerId })}
                            className="block rounded text-left break-words text-sm font-semibold text-zinc-900 hover:underline focus-visible:outline-primary dark:text-zinc-100"
                          >
                            {assignment.workerName}
                          </button>
                          {workerPhone && (
                            <a
                              href={phoneHref(workerPhone)}
                              aria-label={`${assignment.workerName}, ${workerPhone} руу залгах`}
                              className="mt-0.5 block w-fit rounded break-words text-xs tabular-nums text-zinc-600 underline underline-offset-2 hover:text-primary focus-visible:outline-primary dark:text-zinc-400"
                            >
                              {workerPhone}
                            </a>
                          )}
                        </span>
                      </div>

                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-400/10 dark:text-blue-300">
                          <Home size={17} aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs text-zinc-600 dark:text-zinc-400 @3xl:hidden">Айл</span>
                          <button
                            type="button"
                            aria-label={`Айл: ${assignment.householdName}`}
                            onClick={() => setDetail({ type: 'household', id: assignment.householdId })}
                            className="block rounded text-left break-words text-sm font-semibold text-zinc-900 hover:underline focus-visible:outline-primary dark:text-zinc-100"
                          >
                            {assignment.householdName}
                          </button>
                          {householdPhone && (
                            <a
                              href={phoneHref(householdPhone)}
                              aria-label={`${assignment.householdName}, ${householdPhone} руу залгах`}
                              className="mt-0.5 block w-fit rounded break-words text-xs tabular-nums text-zinc-600 underline underline-offset-2 hover:text-primary focus-visible:outline-primary dark:text-zinc-400"
                            >
                              {householdPhone}
                            </a>
                          )}
                          {secondPhone && (
                            <span className="mt-0.5 block break-words text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
                              <DetailPhoneLink phone={secondPhone} /> · Нэмэлт
                            </span>
                          )}
                        </span>
                      </div>

                      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2 dark:border-zinc-800 @sm:col-span-2 @3xl:contents">
                        <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${isEnded ? 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300' : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300'}`}>
                          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                          {isEnded ? 'Салсан' : 'Идэвхтэй'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAssignmentStatus(assignment.id, isEnded ? 'restore' : 'end')}
                          disabled={updatingAssignmentId !== null}
                          className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-current disabled:opacity-50 @3xl:justify-self-end ${
                            isEnded
                              ? 'text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-400/10'
                              : 'text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-400/10'
                          }`}
                        >
                          <ActionIcon size={14} aria-hidden="true" />
                          {updatingAssignmentId === assignment.id ? pendingLabel : actionLabel}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div className="rounded-[2rem] border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/40 p-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-white dark:bg-zinc-950 text-zinc-400 flex items-center justify-center mx-auto mb-5 border border-zinc-100 dark:border-zinc-800">
                <Users size={28} />
              </div>
              <h4 className="text-lg font-black text-zinc-900 dark:text-white">{assignments.length ? 'Хайлтад тохирох холболт алга' : 'Одоогоор холболт алга'}</h4>
              <p className="text-sm font-bold text-zinc-400 mt-2">{assignments.length ? 'Хайлт эсвэл төлөвийн шүүлтүүрээ өөрчилнө үү.' : 'Зүүн талын формоор эхний ажилтан-айлын холболтыг үүсгэнэ.'}</p>
            </div>
          )}
        </section>
      </div>

      {detail && (
        <dialog ref={detailDialog} aria-labelledby="assignment-detail-title" onCancel={() => setDetail(null)}
          className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none items-center justify-center bg-transparent p-4 open:flex backdrop:bg-zinc-950/50" onMouseDown={event => { if (event.target === event.currentTarget) setDetail(null); }}>
          <section className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[2rem] bg-white dark:bg-zinc-900 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 p-6 sm:p-8">
              <div className="flex items-center gap-4 min-w-0">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${detail.type === 'worker' ? 'bg-emerald-50 text-emerald-500' : 'bg-blue-50 text-blue-500'}`}>{detail.type === 'worker' ? <UserRound size={25} /> : <Home size={25} />}</div>
                <div className="min-w-0"><p className="text-xs font-black uppercase tracking-widest text-zinc-400">{detail.type === 'worker' ? 'Ажилтан' : 'Айл'}</p><h3 id="assignment-detail-title" className="text-2xl font-black text-zinc-900 dark:text-white truncate">{detailUser?.name || (detail.type === 'worker' ? 'Ажилтан' : 'Айл')}</h3></div>
              </div>
              <button type="button" onClick={() => setDetail(null)} aria-label="Хаах" className="rounded-xl p-2 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"><X size={20} /></button>
            </div>
            <div className="p-6 sm:p-8 space-y-7">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-950 p-4"><p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-2">Холбоо барих</p><div className="space-y-2 text-sm font-bold text-zinc-700 dark:text-zinc-200"><p className="flex items-center gap-2"><Phone size={15} className="text-primary shrink-0" />{detailUser?.phone?.trim() ? <DetailPhoneLink phone={detailUser.phone.trim()} /> : 'Утас бүртгээгүй'}</p>{detail.type === 'household' && assignmentDetails?.secondPhone?.trim() && <p className="flex items-center gap-2"><Phone size={15} className="text-primary shrink-0" /><DetailPhoneLink phone={assignmentDetails.secondPhone.trim()} /> <span className="text-xs text-zinc-400">нэмэлт</span></p>}<p className="flex items-center gap-2 break-all"><Mail size={15} className="text-primary shrink-0" />{detailUser?.email || 'Имэйл бүртгээгүй'}</p></div></div>
                {detail.type === 'household' ? <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-950 p-4"><p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-2">Айлын хаяг</p><p className="flex items-start gap-2 text-sm font-bold text-zinc-700 dark:text-zinc-200"><MapPin size={16} className="text-primary mt-0.5 shrink-0" />{assignmentDetails?.address || 'Хаяг бүртгээгүй'}</p></div> : <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-950 p-4"><p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-2">Ажилтны мэдээлэл</p><div className="space-y-2 text-sm font-bold text-zinc-700 dark:text-zinc-200"><p>Баг: {detailUser?.teamName || 'Багт холбогдоогүй'}</p>{detailUser?.birthDate && <p>Төрсөн огноо: {detailUser.birthDate}</p>}</div></div>}
              </div>
              {detail.type === 'worker' && assignmentDetails && (
                assignmentDetails.applicationId ? (
                  <Link to={`/applications?status=active&application=${encodeURIComponent(assignmentDetails.applicationId)}`}
                    className="inline-flex items-center rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                    Анкетын мэдээлэл харах
                  </Link>
                ) : <p className="text-sm text-zinc-500">Энэ ажилтанд холбогдсон анкет алга.</p>
              )}
              {detail.type === 'household' && assignmentDetails && (
                assignmentDetails.orderId ? (
                  <Link to={`/orders/${encodeURIComponent(assignmentDetails.orderId)}`} state={{ fromAssignments: true }}
                    className="inline-flex items-center rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                    Захиалгын мэдээлэл харах
                  </Link>
                ) : <p className="text-sm text-zinc-500">Энэ айлд холбогдсон захиалга алга.</p>
              )}
              <div><h4 className="mb-4 flex items-center gap-2 font-black text-zinc-900 dark:text-white"><History size={18} className="text-primary" />Холболтын түүх <span className="text-zinc-400">({detailHistory.length})</span></h4>
                {detailHistory.length ? <div className="space-y-3">{detailHistory.map(item => <div key={item.id} className="rounded-2xl border border-zinc-100 dark:border-zinc-800 p-4"><div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"><div className="min-w-0"><p className="font-black text-zinc-900 dark:text-white truncate">{item.workerName} <span className="text-zinc-400">→</span> {item.householdName}</p><p className="mt-1 text-xs font-bold text-zinc-400">Эхэлсэн: {new Date(item.createdAt).toLocaleDateString('mn-MN')}{item.endedAt ? ` · Салсан: ${new Date(item.endedAt).toLocaleDateString('mn-MN')}` : ''}</p></div><span className={`w-fit rounded-xl px-3 py-1.5 text-[10px] font-black uppercase tracking-widest ${item.endedAt ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500' : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600'}`}>{item.endedAt ? 'Салсан' : 'Идэвхтэй'}</span></div></div>)}</div> : <p className="rounded-2xl bg-zinc-50 dark:bg-zinc-950 p-5 text-sm font-bold text-zinc-400">Холболтын түүх олдсонгүй.</p>}
              </div>
            </div>
          </section>
        </dialog>
      )}
    </div>
  );
};
