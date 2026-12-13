import React from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Edit3, Star, Users } from 'lucide-react';
import { ProfileImage } from '../../components/ProfileImage';
import { RatingStars } from '../../components/RatingStars';
import { Assignment, Rating, UserDirectoryEntry } from '../../types';

interface HouseholdDashboardViewProps {
  assignments: Assignment[];
  workers: UserDirectoryEntry[];
  ratings: Rating[];
  setShowRatingModal: (data: { workerId: string; workerName: string; month?: number; year?: number } | null) => void;
  setRatingForm: (f: { score: number; comment: string; month: number; year: number }) => void;
}

const monthNames = ['1-р сар', '2-р сар', '3-р сар', '4-р сар', '5-р сар', '6-р сар', '7-р сар', '8-р сар', '9-р сар', '10-р сар', '11-р сар', '12-р сар'];

const periodKey = (month: number, year: number) => `${year}-${month}`;

const monthStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);

const buildRatingMonths = (assignment: Assignment) => {
  const start = monthStart(new Date(assignment.createdAt));
  const now = monthStart(new Date());
  const end = assignment.endedAt ? monthStart(new Date(assignment.endedAt)) : now;
  const months: { month: number; year: number }[] = [];

  for (let cursor = new Date(start); cursor <= end && cursor <= now; cursor.setMonth(cursor.getMonth() + 1)) {
    months.push({ month: cursor.getMonth() + 1, year: cursor.getFullYear() });
  }

  return months;
};

export const HouseholdDashboardView = ({
  assignments,
  workers,
  ratings,
  setShowRatingModal,
  setRatingForm,
}: HouseholdDashboardViewProps) => {
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  const openRating = (assignment: Assignment, month: number, year: number, rating?: Rating) => {
    setRatingForm({
      score: rating?.score ?? 5,
      comment: rating?.comment ?? '',
      month,
      year,
    });
    setShowRatingModal({ workerId: assignment.workerId, workerName: assignment.workerName, month, year });
  };

  const currentMonthDue = assignments.filter(assignment => (
    buildRatingMonths(assignment).some(period => period.month === currentMonth && period.year === currentYear)
    && !ratings.some(rating => rating.workerId === assignment.workerId && rating.householdId === assignment.householdId
      && rating.month === currentMonth && rating.year === currentYear)
  ));

  return (
    <div className="space-y-10">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-zinc-900 dark:text-white">Миний ажилчид</h2>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium mt-1">Та өөрийн ажилчдад сар бүр үнэлгээ өгч, санал хүсэлтээ илгээх боломжтой</p>
        </div>
      </header>

      <section aria-labelledby="household-tasks" className="space-y-3 rounded-3xl border border-zinc-200 bg-white p-4 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="household-tasks" className="text-xl font-bold">Хийх ажил</h2>
          <Link to="/ratings" className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800">
            Үнэлгээний түүх <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        {currentMonthDue.length > 0 && (
          <>
            <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">Энэ сард үнэлэх ажилтан ({currentMonthDue.length})</h3>
            <ul className="flex flex-wrap gap-2">
              {currentMonthDue.map(assignment => (
                <li key={assignment.id} className="min-w-0">
                  <button type="button" onClick={() => openRating(assignment, currentMonth, currentYear)} className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl bg-primary px-4 text-left text-sm font-bold text-white hover:bg-primary-hover">
                    <Star size={16} className="shrink-0" aria-hidden="true" /> {assignment.workerName}-д үнэлгээ өгөх
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {assignments.length > 0 ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {assignments.map(assign => {
            const worker = workers.find(w => w.uid === assign.workerId);
            const assignmentRatings = ratings
              .filter(rating => rating.workerId === assign.workerId && rating.householdId === assign.householdId)
              .sort((a, b) => (b.year - a.year) || (b.month - a.month) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            const latestRating = assignmentRatings[0];
            const ratedKeys = new Set(assignmentRatings.map(rating => periodKey(rating.month, rating.year)));
            const expectedMonths = buildRatingMonths(assign);
            const missingMonths = expectedMonths.filter(item => !ratedKeys.has(periodKey(item.month, item.year)));
            const isActive = !assign.endedAt || monthStart(new Date(assign.endedAt)) >= monthStart(new Date());

            return (
              <motion.div
                whileHover={{ y: -3 }}
                key={assign.id}
                className="bg-white dark:bg-zinc-900/50 p-7 rounded-3xl border border-zinc-200/60 dark:border-zinc-800 shadow-soft hover:shadow-heavy transition-all"
              >
                <div className="flex items-start gap-5 mb-6">
                  <ProfileImage url={worker?.photoURL} name={assign.workerName} size="lg" />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-black text-xl text-zinc-900 dark:text-white tracking-tight truncate">{assign.workerName}</h3>
                      <span className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest ${isActive ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'}`}>
                        {isActive ? 'Идэвхтэй' : 'Салсан'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <RatingStars rating={worker?.averageRating || 0} size={14} />
                      <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">({worker?.ratingCount || 0} үнэлгээ)</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-6">
                  <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800 p-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Өгсөн</p>
                    <p className="text-2xl font-black text-zinc-900 dark:text-white mt-1">{assignmentRatings.length}</p>
                  </div>
                  <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800 p-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Дутуу</p>
                    <p className="text-2xl font-black text-zinc-900 dark:text-white mt-1">{missingMonths.length}</p>
                  </div>
                </div>

                {missingMonths.length > 0 ? (
                  <div className="space-y-3 mb-6">
                    <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
                      <Calendar size={16} />
                      <p className="text-xs font-black uppercase tracking-widest">Нөхөж оруулах сарууд</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {missingMonths.map(item => (
                        <button
                          key={periodKey(item.month, item.year)}
                          onClick={() => openRating(assign, item.month, item.year)}
                          className="px-3 py-2 rounded-xl bg-primary/10 text-primary text-xs font-black hover:bg-primary hover:text-white transition-colors"
                        >
                          {monthNames[item.month - 1]}, {item.year}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 p-4 mb-6 text-sm font-black">
                    Бүх шаардлагатай сарын үнэлгээ өгөгдсөн байна.
                  </div>
                )}

                {latestRating && (
                  <button
                    onClick={() => openRating(assign, latestRating.month, latestRating.year, latestRating)}
                    className="w-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 font-bold py-4 rounded-2xl flex items-center justify-center gap-3 hover:scale-[1.01] transition-all shadow-lg shadow-zinc-900/10 active:scale-[0.98]"
                  >
                    <Edit3 size={18} />
                    Сүүлийн үнэлгээг засах ({monthNames[latestRating.month - 1]}, {latestRating.year})
                  </button>
                )}

                {!latestRating && missingMonths.length === 0 && (
                  <button
                    onClick={() => openRating(assign, currentMonth, currentYear)}
                    className="w-full bg-primary text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-3 hover:bg-primary-hover transition-all shadow-lg shadow-primary/10 active:scale-[0.98]"
                  >
                    <Star size={20} />
                    Үнэлгээ өгөх
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-[2rem] border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/40 p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white dark:bg-zinc-950 text-zinc-400 flex items-center justify-center mx-auto mb-5 border border-zinc-100 dark:border-zinc-800">
            <Users size={28} />
          </div>
          <h3 className="text-lg font-black text-zinc-900 dark:text-white">Одоогоор холбогдсон ажилтан алга</h3>
          <p className="text-sm font-bold text-zinc-400 mt-2">Админ ажилтан холбосны дараа энд харагдана.</p>
        </div>
      )}
    </div>
  );
};
