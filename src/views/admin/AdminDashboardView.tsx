import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Cake, CalendarClock, ClipboardList, FileText, Filter, Home, ImageIcon, Link2, ShoppingBag, Star } from 'lucide-react';
import { ProfileImage } from '../../components/ProfileImage';
import { StatsCard } from '../../components/StatsCard';
import type { Assignment, Order, Rating, UserDirectoryEntry, UserRole } from '../../types';
import { api } from '../../api';

type StaffRole = Exclude<UserRole, 'household' | 'worker'>;

const workQueues = {
  contracts: {
    label: 'Энэ сард дуусах гэрээ',
    href: '/orders?status=ending-this-month',
    endpoint: '/api/orders?status=ending-this-month&limit=3',
    icon: CalendarClock,
    color: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  },
  orders: {
    label: 'Хүлээгдэж буй захиалга',
    href: '/orders?status=pending',
    endpoint: '/api/orders?status=pending&limit=1',
    icon: ClipboardList,
    color: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  },
  applications: {
    label: 'Батлагдаагүй анкет',
    href: '/applications?status=pending',
    endpoint: '/api/staffs?status=pending&limit=1',
    icon: FileText,
    color: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
  },
};

type QueueKey = keyof typeof workQueues;
type QueueResult = { total: number; upcoming?: Order[] };

const queuesByRole: Record<StaffRole, readonly QueueKey[]> = {
  admin: ['contracts', 'orders', 'applications'],
  accountant: ['contracts', 'orders'],
  hr: ['applications'],
  relationship_manager: ['contracts', 'orders', 'applications'],
};

const actionsByRole: Record<StaffRole, { label: string; href: string }[]> = {
  admin: [
    { label: 'Ажилтан холбох', href: '/assignments' },
    { label: 'Хэрэглэгчид', href: '/users' },
    { label: 'Шинэ нийтлэл', href: '/articles/new' },
    { label: 'Ангилал удирдах', href: '/categories' },
  ],
  accountant: [{ label: 'Үнэлгээнүүд', href: '/ratings' }],
  hr: [{ label: 'Хэрэглэгчид', href: '/users' }],
  relationship_manager: [
    { label: 'Ажилтан холбох', href: '/assignments' },
    { label: 'Хэрэглэгчид', href: '/users' },
  ],
};

type BirthdayEntry = {
  uid: string;
  name: string;
  role: UserRole;
  birthDate: string;
  photoURL?: string;
  phone?: string;
  daysAway: number;
};

interface AdminDashboardViewProps {
  role: StaffRole;
  workers: UserDirectoryEntry[];
  households: UserDirectoryEntry[];
  ratings: Rating[];
  assignments: Assignment[];
  categoryCount: number;
  totalArticles: number;
  totalOrders: number;
}

const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ulaanbaatar', dateStyle: 'short' });
const roleLabels: Record<UserRole, string> = {
  admin: 'Админ', accountant: 'Нягтлан', hr: 'Хүний нөөц', relationship_manager: 'Харилцааны менежер',
  worker: 'Ажилтан', household: 'Айл',
};

export function AdminDashboardView({ role, workers, households, ratings, assignments, categoryCount, totalArticles, totalOrders }: AdminDashboardViewProps) {
  const queueKeys = queuesByRole[role];
  const [queues, setQueues] = useState<Partial<Record<QueueKey, QueueResult | null>>>({});
  const [birthdays, setBirthdays] = useState<BirthdayEntry[] | null>();
  const isAdmin = role === 'admin';
  const canManageOrders = queueKeys.includes('orders');
  const canManageAssignments = role === 'admin' || role === 'relationship_manager';
  const upcoming = queues.contracts?.upcoming ?? [];
  const today = localDate.format(new Date());

  useEffect(() => {
    let current = true;
    setQueues({});
    for (const key of queueKeys) {
      void api.get<{ total: number; data?: Order[] }>(workQueues[key].endpoint).then(result => {
        if (!Number.isSafeInteger(result.total) || (key === 'contracts' && !Array.isArray(result.data))) {
          throw new Error('Invalid work queue response');
        }
        if (current) setQueues(previous => ({
          ...previous,
          [key]: { total: result.total, upcoming: key === 'contracts' ? result.data : undefined },
        }));
      }).catch(() => {
        if (current) setQueues(previous => ({ ...previous, [key]: null }));
      });
    }
    return () => { current = false; };
  }, [queueKeys]);

  useEffect(() => {
    if (!isAdmin) return;
    let current = true;
    setBirthdays(undefined);
    void api.get<BirthdayEntry[]>('/api/birthdays/upcoming').then(data => {
      if (current) setBirthdays(data);
    }).catch(() => {
      if (current) setBirthdays(null);
    });
    return () => { current = false; };
  }, [isAdmin]);

  return (
    <div className="mx-auto max-w-[1600px] space-y-7 pb-16">
      <h1 className="text-3xl font-black tracking-tight text-zinc-900 dark:text-white">Хяналтын самбар</h1>

      <section aria-labelledby="staff-tasks" className="space-y-4 rounded-3xl border border-zinc-200 bg-white p-4 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 id="staff-tasks" className="text-xl font-bold">Хийх ажил</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-3">
          {queueKeys.map(key => {
            const { label, href, icon: Icon, color } = workQueues[key];
            const result = queues[key];
            return (
              <Link key={key} to={href} className="group flex min-w-0 items-center gap-3 rounded-2xl border border-zinc-200 p-3 transition-colors hover:border-primary/40 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-4 dark:border-zinc-700 dark:hover:bg-zinc-800">
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${color}`}>
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-zinc-900 dark:text-zinc-100">{label}</span>
                  <span aria-live="polite" className={result ? 'block text-2xl font-black tabular-nums' : 'block text-xs text-zinc-600 dark:text-zinc-300'}>
                    {result ? result.total : result === null ? 'Тоо ачаалсангүй' : 'Ачаалж байна…'}
                  </span>
                </span>
                <ArrowRight size={17} aria-hidden="true" className="shrink-0 text-zinc-500 group-hover:text-primary" />
              </Link>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          {actionsByRole[role].map(action => (
            <Link key={action.href} to={action.href} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-zinc-200 px-3 text-sm font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
              {action.label} <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ))}
        </div>

        {upcoming.length > 0 && (
          <div className="border-t border-zinc-200 pt-3 dark:border-zinc-700">
            <h3 className="mb-1 text-sm font-bold text-zinc-700 dark:text-zinc-200">Хамгийн ойр дуусах гэрээнүүд</h3>
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {upcoming.map(order => {
                const date = order.contractEndDate?.slice(0, 10);
                const daysLeft = date ? (Date.parse(date) - Date.parse(today)) / 86_400_000 : undefined;
                const name = [order.lastName, order.firstName].filter(Boolean).join(' ') || 'Нэргүй захиалагч';
                return (
                  <li key={order.id}>
                    <Link to={`/orders/${order.id}?status=ending-this-month`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg px-2 py-3 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800">
                      <span className="min-w-0 break-words font-semibold">{name}</span>
                      <span className="flex flex-wrap items-center gap-x-3 text-zinc-600 dark:text-zinc-300">
                        {date && <time dateTime={date}>{date.replaceAll('-', '.')}</time>}
                        {daysLeft === 0 && <span className="font-bold text-amber-700 dark:text-amber-300">Өнөөдөр</span>}
                        {daysLeft !== undefined && daysLeft > 0 && <span>{daysLeft} хоног үлдсэн</span>}
                        <ArrowRight size={15} aria-hidden="true" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      <section aria-labelledby="dashboard-summary" className="space-y-3">
        <h2 id="dashboard-summary" className="text-lg font-bold">Тойм</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatsCard title="Сул ажилтан" value={workers.filter(worker => worker.availability === 'available').length} icon={Briefcase} color="bg-emerald-500" trend={`${workers.length} нийт`} />
          <StatsCard title="Бүртгэлтэй айл" value={households.length} icon={Home} color="bg-blue-500" />
          {canManageAssignments && <StatsCard title="Идэвхтэй холболт" value={assignments.filter(assignment => !assignment.endedAt).length} icon={Link2} color="bg-primary" />}
          {canManageOrders && <StatsCard title="Нийт захиалга" value={totalOrders} icon={ShoppingBag} color="bg-violet-500" />}
          {role !== 'hr' && <StatsCard title="Дундаж үнэлгээ" value={ratings.length ? (ratings.reduce((sum, rating) => sum + rating.score, 0) / ratings.length).toFixed(1) : '—'} icon={Star} color="bg-amber-500" trend={`${ratings.length} үнэлгээ`} />}
          {isAdmin && <StatsCard title="Нийтлэл" value={totalArticles} icon={ImageIcon} color="bg-primary" />}
          {isAdmin && <StatsCard title="Ангилал" value={categoryCount} icon={Filter} color="bg-indigo-500" />}
        </div>
      </section>

      {isAdmin && (
        <section aria-labelledby="upcoming-birthdays" className="rounded-3xl border border-zinc-200 bg-white p-4 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 id="upcoming-birthdays" className="mb-3 flex items-center gap-2 text-lg font-bold"><Cake size={19} aria-hidden="true" /> Ойрын төрсөн өдрүүд</h2>
          {birthdays?.length ? (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {birthdays.map(person => (
                <li key={person.uid} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                  <ProfileImage url={person.photoURL} name={person.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-semibold">{person.name}</p>
                    <p className="text-zinc-600 dark:text-zinc-300">{roleLabels[person.role]} · {person.birthDate}{person.phone && ` · ${person.phone}`}</p>
                  </div>
                  <span className="text-zinc-600 dark:text-zinc-300">{person.daysAway === 0 ? 'Өнөөдөр' : `${person.daysAway} хоногийн дараа`}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p role="status" className="text-sm text-zinc-600 dark:text-zinc-300">
              {birthdays === undefined ? 'Ачаалж байна…' : birthdays === null ? 'Төрсөн өдрийн мэдээллийг ачаалж чадсангүй.' : 'Ойрын 3 хоногт төрсөн өдөр байхгүй байна.'}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
