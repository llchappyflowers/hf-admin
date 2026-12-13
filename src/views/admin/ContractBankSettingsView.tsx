import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../../api';
import { useApp } from '../../context/AppContext';

const path = '/api/settings/contract-bank';
const emptyDetails = { bankName: '', bankAccount: '', accountName: '' };
const fields = [
  { id: 'bankName', label: 'Банкны нэр', maxLength: 120 },
  { id: 'bankAccount', label: 'Дансны дугаар', maxLength: 60 },
  { id: 'accountName', label: 'Данс эзэмшигчийн нэр', maxLength: 120 },
] as const;

export function ContractBankSettingsView() {
  const { profile } = useApp();
  const isAdmin = profile?.role === 'admin';
  const [details, setDetails] = useState<typeof emptyDetails | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAdmin) return;
    let current = true;
    api.get<typeof emptyDetails | null>(path).then(value => {
      if (current) setDetails(value ?? emptyDetails);
    }).catch((err: unknown) => {
      if (current) setError(err instanceof Error ? err.message : 'Банкны дансны тохиргоог уншиж чадсангүй.');
    });
    return () => { current = false; };
  }, [isAdmin, loadAttempt]);

  async function save() {
    if (saving || !details) return;
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      setDetails(await api.put<typeof emptyDetails>(path, details));
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Банкны дансны тохиргоог хадгалж чадсангүй.');
    } finally {
      setSaving(false);
    }
  }

  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  return (
    <section className="max-w-2xl space-y-5 rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-black text-zinc-900 dark:text-white">Банкны дансны тохиргоо</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Энэ дансны мэдээллийг айлд илгээх гэрээний төлбөрийн имэйлд ашиглана.</p>
      </header>

      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
      {!details && (error
        ? <button type="button" onClick={() => { setError(''); setLoadAttempt(value => value + 1); }} className="font-bold text-primary">Дахин унших</button>
        : <p role="status" className="text-sm text-zinc-500">Тохиргоо уншиж байна…</p>)}
      {details && (
        <form className="space-y-4" onSubmit={event => { event.preventDefault(); void save(); }}>
          {fields.map(field => (
            <label key={field.id} htmlFor={field.id} className="block text-sm font-bold text-zinc-800 dark:text-zinc-200">
              {field.label}
              <input id={field.id} value={details[field.id]} required maxLength={field.maxLength} disabled={saving}
                onChange={event => { setDetails({ ...details, [field.id]: event.target.value }); setSaved(false); }}
                className="mt-2 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 font-normal outline-none focus:border-primary dark:border-zinc-700 dark:bg-zinc-950" />
            </label>
          ))}
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={saving}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-50">
              {saving ? 'Хадгалж байна…' : 'Хадгалах'}
            </button>
            {saved && <p role="status" className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Банкны дансны тохиргоо хадгалагдлаа.</p>}
          </div>
        </form>
      )}
    </section>
  );
}
