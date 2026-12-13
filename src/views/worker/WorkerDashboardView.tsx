import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star } from 'lucide-react';
import type { UserProfile, WorkerAvailability } from '../../types';

interface WorkerDashboardViewProps {
  profile: UserProfile;
  updateAvailability: (status: WorkerAvailability) => Promise<void>;
}

const availabilityOptions: { value: WorkerAvailability; label: string }[] = [
  { value: 'available', label: 'Идэвхтэй' },
  { value: 'busy', label: 'Завгүй' },
  { value: 'on-leave', label: 'Амралттай' },
];

export function WorkerDashboardView({ profile, updateAvailability }: WorkerDashboardViewProps) {
  const [saving, setSaving] = useState(false);
  const availability = profile.availability ?? 'available';

  async function selectAvailability(status: WorkerAvailability) {
    if (saving || status === availability) return;
    setSaving(true);
    try {
      await updateAvailability(status);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-7 pb-16">
      <h1 className="text-3xl font-black tracking-tight">Миний самбар</h1>
      <section aria-labelledby="worker-tasks" className="space-y-4 rounded-3xl border border-zinc-200 bg-white p-4 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 id="worker-tasks" className="text-xl font-bold">Хийх ажил</h2>
        <div>
          <h3 id="worker-availability" className="mb-2 text-sm font-semibold">Ажлын төлөвөө шинэчлэх</h3>
          <div role="group" aria-labelledby="worker-availability" className="flex flex-wrap gap-2">
            {availabilityOptions.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={availability === value}
                disabled={saving}
                onClick={() => void selectAvailability(value)}
                className="min-h-11 rounded-xl border border-zinc-200 px-4 text-sm font-semibold hover:bg-zinc-100 aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary disabled:opacity-60 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >{label}</button>
            ))}
          </div>
          {saving && <p role="status" className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">Төлөв хадгалж байна…</p>}
        </div>
        <div className="flex flex-wrap gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-700">
          {[{ label: 'Үнэлгээний түүх', href: '/ratings' }, { label: 'Зурвасууд', href: '/messages' }].map(action => (
            <Link key={action.href} to={action.href} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-zinc-200 px-3 text-sm font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
              {action.label} <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-3xl border border-zinc-200 bg-white p-4 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Star size={19} className="text-amber-600" aria-hidden="true" /> Дундаж үнэлгээ</h2>
          <p className="mt-2 text-3xl font-black tabular-nums">{profile.ratingCount ? (profile.averageRating ?? 0).toFixed(1) : '—'}</p>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">{profile.ratingCount ?? 0} үнэлгээ</p>
        </section>
        <section className="rounded-3xl border border-zinc-200 bg-white p-4 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-lg font-bold">Миний мэдээлэл</h2>
          <dl className="mt-2 space-y-2 text-sm">
            <div><dt className="text-zinc-600 dark:text-zinc-300">Бүтэн нэр</dt><dd className="break-words font-semibold">{profile.name}</dd></div>
            <div><dt className="text-zinc-600 dark:text-zinc-300">Бүртгэлтэй имэйл</dt><dd className="break-words font-semibold">{profile.email || '—'}</dd></div>
          </dl>
        </section>
      </div>
    </div>
  );
}
