import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '../../api';
import type { Staff } from '../../types';

const workOptions = [
  ['childcare', 'Хүүхэд асрагч'],
  ['personalAssistant', 'Эзэгтэйн туслах'],
  ['housekeeping', 'Гэрийн үйлчлэгч'],
  ['seniorcare', 'Өндөр настан асрагч'],
];

const conditionOptions = [
  ['liveIn5or6Days', 'Ажлын 5 өдөр болон 6 өдөр байрлаж ажиллах'],
  ['5daysWorkweek', 'Ажлын 5 өдөр 09:00-18:00 цагаар ажиллах'],
  ['shiftOrFlexible', 'Ээлжээр ажиллах буюу сонголтот өдөр ажлын цагаар ажиллах'],
  ['fiveDaysPartTime', 'Ажлын 5 өдөр богино цагаар ажиллах'],
  ['hourly', 'Цагаар ажиллах'],
  ['regularWeekend', 'Бямба, ням гаригт тогтмол ажиллах'],
];

const fields = [
  { name: 'last_name', label: 'Овог' },
  { name: 'first_name', label: 'Нэр' },
  { name: 'phone', label: 'Утас', type: 'tel' },
  { name: 'email', label: 'Имэйл', type: 'email' },
  { name: 'choseWork', label: 'Сонгосон ажил', options: workOptions },
  { name: 'choseWorkCondition', label: 'Ажлын нөхцөл', options: conditionOptions },
  { name: 'howLong', label: 'Хугацаа' },
] as const;

const fieldClass = 'mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-primary/30 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white';

export type ApplicationAction = 'edit' | 'delete' | 'cancel';

type Props = {
  action: ApplicationAction;
  staff: Staff;
  onClose: () => void;
  onSaved: (staff: Staff) => void;
  onDeleted: () => void;
};

export function ApplicationDialog({ action, staff, onClose, onSaved, onDeleted }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const editing = action === 'edit';
  const title = editing ? 'Анкет засах' : action === 'cancel' ? 'Анкет цуцлах' : 'Анкет устгах';
  const name = [staff.last_name, staff.first_name].filter(Boolean).join(' ') || staff.phone || staff.email;

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const close = () => {
    dialog.current?.close();
    onClose();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const path = `/api/staffs/${staff.id}`;
      if (editing) {
        const changes = Object.fromEntries([...form].filter(([name, value]) => value !== (staff[name as keyof Staff] ?? '')));
        if (Object.keys(changes).length) {
          const updated = await api.patch<Staff>(path, changes);
          onSaved(updated);
        }
      } else if (action === 'cancel') {
        onSaved(await api.patch<Staff>(`${path}/cancel`));
      } else {
        await api.delete(path);
        onDeleted();
      }
      close();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Үйлдлийг гүйцэтгэж чадсангүй.');
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="application-dialog-title"
      onKeyDown={event => { if (event.key === 'Escape') event.stopPropagation(); }}
      onCancel={event => { event.preventDefault(); if (!busy) close(); }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl bg-white p-6 text-zinc-900 shadow-2xl backdrop:bg-zinc-950/60 dark:bg-zinc-900 dark:text-white sm:p-8"
    >
      <h2 id="application-dialog-title" className="mb-5 text-xl font-black">{title}</h2>
      <form onSubmit={submit} noValidate aria-busy={busy}>
        {editing ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map(field => {
              const value = staff[field.name] ?? '';
              return (
                <label key={field.name} className={`block text-sm font-bold ${'options' in field ? 'sm:col-span-2' : ''}`}>
                  {field.label}
                  {'options' in field ? (
                    <select name={field.name} defaultValue={value} disabled={busy} className={fieldClass}>
                      <option value="">Сонгоогүй</option>
                      {value && !field.options.some(([key]) => key === value) && <option value={value}>{value}</option>}
                      {field.options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                  ) : (
                    <input name={field.name} type={'type' in field ? field.type : 'text'} defaultValue={value} disabled={busy} className={fieldClass} />
                  )}
                </label>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2 text-sm text-zinc-600 dark:text-zinc-300">
            {name && <p className="font-bold">{name}</p>}
            <p>{action === 'cancel' ? 'Энэ анкетыг цуцлах уу? Анкет батлагдсан жагсаалтаас хасагдана.' : 'Энэ анкетыг устгах уу?'}</p>
          </div>
        )}
        {error && <p role="alert" className="mt-4 text-sm text-rose-600 dark:text-rose-400">{error}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={close} disabled={busy} className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-bold disabled:opacity-50 dark:border-zinc-700">{action === 'cancel' ? 'Буцах' : 'Цуцлах'}</button>
          <button type="submit" disabled={busy} className={`rounded-xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 ${editing ? 'bg-primary hover:bg-primary-hover' : 'bg-rose-600 hover:bg-rose-700'}`}>
            {editing ? 'Хадгалах' : action === 'cancel' ? 'Анкет цуцлах' : 'Устгах'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
