import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { api } from '../../api';
import { useApp } from '../../context/AppContext';
import type { ContractPayment, Order } from '../../types';

type ReviewInvoice = ContractPayment & { outstandingAmount: number };
type ReviewData = {
  recipientEmail: string | null;
  review: { conclusion: string; authorName: string; recipientEmail: string; sentAt: string | null } | null;
  invoices: ReviewInvoice[];
};

const money = new Intl.NumberFormat('mn-MN', { maximumFractionDigits: 2 });
const dateTime = new Intl.DateTimeFormat('mn-MN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ulaanbaatar' });
const formatMoney = (value: number) => `${money.format(value)} ₮`;
const formatDateTime = (value: string) => dateTime.format(new Date(value));
const period = (invoice: ReviewInvoice) => `${invoice.startDate.replaceAll('-', '.')} – ${invoice.endDate.replaceAll('-', '.')}`;

const secondaryButton = 'rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-bold hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800';
const primaryButton = 'rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-50';
const dangerButton = 'rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50';

function InvoiceList({ title, invoices, unpaid }: { title: string; invoices: ReviewInvoice[]; unpaid?: boolean }) {
  return (
    <section className="min-w-0 space-y-2 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
      <h3 className="font-bold">{title}</h3>
      {invoices.length === 0 && <p className="text-sm text-zinc-500 dark:text-zinc-400">Нэхэмжлэх байхгүй.</p>}
      {invoices.length > 0 && (
        <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
          {invoices.map(invoice => (
            <li key={invoice.id} className="space-y-1 break-words py-2">
              <div className="flex flex-wrap justify-between gap-x-3">
                <span>{period(invoice)}</span>
                <span className="font-bold tabular-nums">{formatMoney(unpaid ? invoice.outstandingAmount : invoice.totalAmount)}</span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {invoice.qpayInvoiceId ? `Нэхэмжлэх № ${invoice.qpayInvoiceId}` : invoice.bankMemo}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function ContractReviewDialog({ order, onClose, onCancelled }: {
  order: Order;
  onClose: () => void;
  onCancelled: () => void;
}) {
  const { profile } = useApp();
  const canSend = profile?.role === 'relationship_manager' || profile?.role === 'admin';
  const [data, setData] = useState<ReviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [conclusion, setConclusion] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'send' | 'cancel' | 'refresh' | null>(null);
  const [confirming, setConfirming] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const path = `/api/orders/${order.id}/contract-review`;

  useEffect(() => {
    let current = true;
    setLoading(true);
    api.get<ReviewData>(path).then(result => {
      if (!current) return;
      setData(result);
      setConclusion(text => text || result.review?.conclusion || '');
    }).catch((err: unknown) => {
      if (current) setError(err instanceof Error ? err.message : 'Гэрээний дүгнэлт уншихад алдаа гарлаа.');
    }).finally(() => {
      if (current) setLoading(false);
    });
    return () => { current = false; };
  }, [path, reload]);

  useEffect(() => {
    dialog.current?.showModal();
    closeButton.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  useLayoutEffect(() => {
    if (busy) heading.current?.focus();
  }, [busy]);

  const close = () => {
    if (busy) return;
    dialog.current?.close();
    onClose();
  };

  const keepTabFocus = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== 'Tab') return;
    const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), textarea:not(:disabled)')];
    const index = controls.indexOf(document.activeElement as HTMLElement);
    if (index === -1 || (event.shiftKey ? index === 0 : index === controls.length - 1)) {
      event.preventDefault();
      const target = (event.shiftKey ? controls.at(-1) : controls[0]) ?? heading.current;
      target?.focus();
    }
  };

  async function sendReview() {
    if (busy || !canSend || !conclusion.trim()) return;
    setBusy('send');
    setError('');
    try {
      setData(await api.post<ReviewData>(path, { conclusion }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Дүгнэлтийн имэйл илгээгдсэнгүй.');
    } finally {
      setBusy(null);
    }
  }

  async function cancelContract() {
    if (busy || !confirming) return;
    setBusy('cancel');
    setError('');
    try {
      await api.delete<Order>(`/api/orders/${order.id}/contract`);
      dialog.current?.close();
      onCancelled();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Гэрээ цуцлахад алдаа гарлаа.');
    } finally {
      setBusy(null);
    }
  }

  async function refresh() {
    if (busy) return;
    setBusy('refresh');
    setError('');
    try {
      const pending = data?.invoices.filter(invoice => invoice.status === 'pending' && invoice.qpayInvoiceId && !invoice.qpayCancelledAt) ?? [];
      await Promise.all(pending.map(invoice => api.post(`/api/orders/${order.id}/contract-payments/${invoice.id}/check`)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'QPay төлөв шалгахад алдаа гарлаа.');
    } finally {
      setReload(value => value + 1);
      setBusy(null);
    }
  }

  const invoices = data?.invoices ?? [];
  const paid = invoices.filter(invoice => invoice.status === 'paid');
  const unpaid = invoices.filter(invoice => invoice.status === 'pending');
  const transactions = invoices.flatMap(invoice => [
    ...invoice.qpayTransactions.map(transaction => ({
      key: `${invoice.id}-qpay-${transaction.id}`, label: `QPay · ${transaction.id}`,
      amount: transaction.amount, recordedAt: invoice.qpayPaidAt,
    })),
    ...(invoice.bankConfirmedAt ? [{
      key: `${invoice.id}-bank`, label: ['Банкны шилжүүлэг', invoice.bankReference, invoice.bankConfirmedByName].filter(Boolean).join(' · '),
      amount: invoice.totalAmount, recordedAt: invoice.bankConfirmedAt,
    }] : []),
  ]);
  const sentAt = data?.review?.sentAt;
  const recipient = sentAt ? data?.review?.recipientEmail : data?.recipientEmail;

  return (
    <dialog ref={dialog} aria-modal="true" aria-labelledby="contract-review-title"
      onCancel={event => { event.preventDefault(); close(); }}
      onKeyDown={keepTabFocus}
      onClick={event => { if (event.target === event.currentTarget) close(); }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-3xl border border-zinc-200 bg-white text-zinc-900 shadow-2xl backdrop:bg-zinc-950/65 backdrop:backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-white">
      <header className="flex items-start justify-between gap-4 border-b border-zinc-100 p-5 dark:border-zinc-800 sm:p-6">
        <div>
          <h2 ref={heading} tabIndex={-1} id="contract-review-title" className="text-2xl font-black">Гэрээ дүгнэх</h2>
          <p className="mt-1 break-all text-sm text-zinc-500 dark:text-zinc-400">
            {[order.lastName, order.firstName].filter(Boolean).join(' ')}{recipient && ` · ${recipient}`}
          </p>
        </div>
        <button ref={closeButton} type="button" aria-label="Хаах" onClick={close} disabled={!!busy}
          className="rounded-xl p-2 text-zinc-500 hover:bg-zinc-100 disabled:opacity-50 dark:hover:bg-zinc-800">
          <X size={20} />
        </button>
      </header>

      <div className="space-y-4 p-5 sm:p-6">
        {loading && <p role="status" className="text-sm text-zinc-500">Гэрээний мэдээлэл уншиж байна…</p>}
        {data && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <InvoiceList title="Төлсөн нэхэмжлэх" invoices={paid} />
              <InvoiceList title="Төлөөгүй нэхэмжлэх" invoices={unpaid} unpaid />
            </div>
            <section className="space-y-2 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
              <h3 className="font-bold">Гүйлгээний хуулга</h3>
              {!transactions.length && <p className="text-sm text-zinc-500 dark:text-zinc-400">Бүртгэсэн гүйлгээ байхгүй.</p>}
              <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
                {transactions.map(transaction => (
                  <li key={transaction.key} className="flex flex-wrap items-start justify-between gap-x-3 py-2">
                    <span className="min-w-0 break-words">{transaction.label}
                      {transaction.recordedAt && <span className="block text-xs text-zinc-500">{formatDateTime(transaction.recordedAt)}</span>}
                    </span>
                    <span className="font-bold tabular-nums">{formatMoney(transaction.amount)}</span>
                  </li>
                ))}
              </ul>
            </section>

            {sentAt && data.review ? (
              <section className="space-y-2 rounded-2xl bg-zinc-50 p-4 dark:bg-zinc-900">
                <h3 className="font-bold">Илгээсэн дүгнэлт</h3>
                <p className="whitespace-pre-wrap break-words text-sm">{data.review.conclusion}</p>
                <p role="status" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {data.review.authorName} · {formatDateTime(sentAt)}
                </p>
              </section>
            ) : canSend ? (
              <form id="contract-review-form" onSubmit={event => { event.preventDefault(); void sendReview(); }}>
                <label htmlFor="contract-review-conclusion" className="mb-2 block font-bold">Дүгнэлт</label>
                <textarea id="contract-review-conclusion" value={conclusion} required maxLength={5000} rows={4} disabled={!!busy}
                  onChange={event => setConclusion(event.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm outline-none focus:border-primary dark:border-zinc-800 dark:bg-zinc-900" />
                {!recipient && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">Айлын имэйл хаягийг бүртгэнэ үү.</p>}
              </form>
            ) : <p className="text-sm text-zinc-500 dark:text-zinc-400">Харилцааны менежер дүгнэлтийг айлд илгээнэ.</p>}

            {sentAt && unpaid.length > 0 && <p className="text-sm text-amber-800 dark:text-amber-300">Гэрээ цуцалсны дараа айл имэйлийн QPay холбоосоор үлдэгдлээ төлөх боломжтой.</p>}
            {confirming && (
              <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-300">
                Гэрээг цуцалснаар айлын нэвтрэх эрх, ажилтны хуваарилалт болон үнэлгээ устах бөгөөд үйлдлийг буцаах боломжгүй.
              </p>
            )}
          </>
        )}
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
      </div>

      <footer className="flex flex-wrap justify-end gap-2 border-t border-zinc-100 p-5 dark:border-zinc-800">
        <button type="button" className={secondaryButton} disabled={!!busy}
          onClick={confirming ? () => setConfirming(false) : close}>{confirming ? 'Болих' : 'Хаах'}</button>
        {(error || data) && !confirming && <button type="button" className={secondaryButton} disabled={!!busy || loading}
          onClick={() => void refresh()}>{busy === 'refresh' ? 'Шалгаж байна…' : 'Төлөв шинэчлэх'}</button>}
        {data && !sentAt && canSend && (
          <button type="submit" form="contract-review-form" className={primaryButton}
            disabled={!!busy || loading || !recipient || !conclusion.trim()}>{busy === 'send' ? 'Илгээж байна…' : 'Дүгнэлтийг айлд илгээх'}</button>
        )}
        {sentAt && (
          <button type="button" className={dangerButton} disabled={!!busy || loading}
            onClick={() => confirming ? void cancelContract() : setConfirming(true)}>
            {busy === 'cancel' ? 'Цуцалж байна…' : confirming ? 'Тийм, цуцлах' : 'Гэрээ цуцлах'}
          </button>
        )}
      </footer>
    </dialog>
  );
}
