import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Filter, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HouseholdRatingsView } from './household/HouseholdRatingsView';
import { WorkerRatingsView } from './worker/WorkerRatingsView';
import { RatingStatistics } from '../components/RatingStatistics';

export const RatingsView = () => {
  const { profile, ratings, workers, fetchRatings, fetchUsers } = useApp();
  const [selectedWorkerId, setSelectedWorkerId] = useState('all');

  useEffect(() => {
    fetchRatings();
    if (profile && ['admin', 'accountant', 'relationship_manager'].includes(profile.role)) fetchUsers();
  }, [fetchRatings, fetchUsers, profile?.role]);

  const workerOptions = useMemo(() => {
    const ratingWorkers = ratings.map(rating => ({ uid: rating.workerId, name: rating.workerName }));
    return Array.from(
      new Map([...workers.map(worker => ({ uid: worker.uid, name: worker.name })), ...ratingWorkers]
        .filter(worker => worker.uid && worker.name)
        .map(worker => [worker.uid, worker])).values()
    ).sort((a, b) => a.name.localeCompare(b.name));
  }, [ratings, workers]);

  if (!profile) return null;

  const canManageRatings = ['admin', 'accountant', 'relationship_manager'].includes(profile.role);
  const visibleRatings = canManageRatings && selectedWorkerId !== 'all'
    ? ratings.filter(rating => rating.workerId === selectedWorkerId)
    : ratings;
  const selectedWorker = workerOptions.find(worker => worker.uid === selectedWorkerId);

  let history;
  switch (profile.role) {
    case 'admin':
    case 'accountant':
    case 'relationship_manager':
      history = <WorkerRatingsView ratings={visibleRatings} isAdmin />;
      break;
    case 'household':
      history = <HouseholdRatingsView ratings={ratings} />;
      break;
    case 'worker':
      history = <WorkerRatingsView ratings={ratings} />;
      break;
    default:
      return <div>Role not supported: {profile.role}</div>;
  }

  return (
    <div className="space-y-6">
      {canManageRatings && (
        <div className="flex flex-col gap-3 rounded-3xl border border-zinc-200/70 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-blue-50 p-3 text-blue-500 dark:bg-blue-500/10">
              <Filter size={19} />
            </div>
            <div>
              <p className="text-sm font-black text-zinc-900 dark:text-white">Ажилтнаар шүүх</p>
              <p className="text-xs font-medium text-zinc-400">Статистик болон үнэлгээний түүх хамт шүүгдэнэ</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 sm:min-w-72">
              <select
                value={selectedWorkerId}
                onChange={event => setSelectedWorkerId(event.target.value)}
                className="w-full appearance-none rounded-2xl border border-zinc-200 bg-zinc-50 py-3 pl-4 pr-10 text-sm font-bold text-zinc-800 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                aria-label="Ажилтан сонгох"
              >
                <option value="all">Бүх ажилтан ({ratings.length} үнэлгээ)</option>
                {workerOptions.map(worker => {
                  const count = ratings.filter(rating => rating.workerId === worker.uid).length;
                  return <option key={worker.uid} value={worker.uid}>{worker.name} ({count})</option>;
                })}
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            </div>
            {selectedWorkerId !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedWorkerId('all')}
                className="rounded-2xl border border-zinc-200 p-3 text-zinc-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-500 dark:border-zinc-700 dark:hover:border-red-500/30 dark:hover:bg-red-500/10"
                aria-label="Шүүлтүүр цэвэрлэх"
                title="Шүүлтүүр цэвэрлэх"
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>
      )}
      {selectedWorker && canManageRatings && (
        <p className="text-sm font-bold text-zinc-500 dark:text-zinc-400">
          <span className="text-zinc-900 dark:text-white">{selectedWorker.name}</span> ажилтны {visibleRatings.length} үнэлгээг харуулж байна.
        </p>
      )}
      <RatingStatistics ratings={visibleRatings} role={profile.role} />
      {history}
    </div>
  );
};
