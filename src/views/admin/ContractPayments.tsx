import { useEffect, useState } from 'react';
import { ReceiptText } from 'lucide-react';
import { api } from '../../api';
import { useApp } from '../../context/AppContext';
import type { ContractPayment } from '../../types';

const statusLabels: Record<ContractPayment['status'], string> = {
  pending: 'Төлбөр хүлээгдэж байна',
  paid: 'Төлсөн',
  not_required: 'Төлбөргүй',
  cancelled: 'Цуцлагдсан',
};
const currencyFormat = new Intl.NumberFormat('mn-MN', { maximumFractionDigits: 2 });
const dateTimeFormat = new Intl.DateTimeFormat('mn-MN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Ulaanbaatar',
});

const formatTugrik = (amount: number) => `${currencyFormat.format(amount)} ₮`;
const formatDate = (date: string) => date.replaceAll('-', '.');
const formatDateTime = (date: string) => dateTimeFormat.format(new Date(date));

const buttonStyle = 'rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold transition hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800';

type PaymentAction = 'deliver' | 'check' | 'confirm-bank';

export function ContractPayments({ orderId, orderStatus, activationEmailFailed }: {
  orderId: string;
  orderStatus?: string;
  activationEmailFailed: boolean;
}) {
  const { profile } = useApp();
  const canConfirm = profile?.role === 'admin' || profile?.role === 'accountant';
  const [payments, setPayments] = useState<ContractPayment[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [reference, setReference] = useState('');
  const path = `/api/orders/${orderId}/contract-payments`;

  useEffect(() => {
    let cancelled = false;
    setPayments(null);
    setLoadError('');
    api.get<ContractPayment[]>(path).then(
      (data) => { if (!cancelled) setPayments(data); },
      (error: unknown) => {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : 'Хуулга уншихад алдаа гарлаа.');
      },
    );
    return () => { cancelled = true; };
  }, [path, loadAttempt]);

  const runAction = async (paymentId: string, action: PaymentAction) => {
    if (busy) return;
    setBusy(true);
    setActionError('');
    try {
      const updated = await api.post<ContractPayment>(`${path}/${paymentId}/${action}`,
        action === 'confirm-bank' ? { confirmed: true, reference } : undefined);
      setPayments((items) => items?.map((payment) => payment.id === updated.id ? updated : payment) ?? null);
      if (action === 'confirm-bank') setConfirming(null);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Төлбөрийн үйлдэл амжилтгүй боллоо.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="contract-payments-title" aria-busy={busy} className="space-y-4 rounded-3xl border border-zinc-200/70 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60">
      <h2 id="contract-payments-title" className="flex items-center gap-3 text-base font-extrabold text-zinc-900 dark:text-white">
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><ReceiptText size={18} /></span>
        Гэрээний төлбөрийн хуулга
      </h2>

      {activationEmailFailed && <p role="alert" className="text-sm text-amber-700 dark:text-amber-300">Айлын нэвтрэх эрх идэвхжсэн. Нэвтрэх нууц үгийн имэйл илгээгдсэнгүй.</p>}
      {loadError && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">{loadError}</p>
          <button type="button" className={buttonStyle} onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Дахин унших</button>
        </div>
      )}
      {actionError && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{actionError}</p>}
      {!payments && !loadError && <p role="status" className="text-sm text-zinc-500">Хуулга уншиж байна…</p>}
      {payments?.length === 0 && <p className="text-sm text-zinc-500 dark:text-zinc-400">Гэрээний төлбөрийн бүртгэл алга.</p>}

      {payments?.map((payment) => {
        const open = !payment.closedAt && orderStatus === 'active';
        const canDeliver = open && payment.status === 'pending' && !payment.qpayCancelledAt && payment.deliveryStatus !== 'sent';
        const canRegisterBank = canConfirm && (open || payment.collectAfterClose) && payment.totalAmount > 0 && !payment.bankConfirmedAt;
        const canCheck = payment.qpayInvoiceId && !payment.qpayPaidAt;
        const isConfirming = confirming === payment.id;

        return (
          <article key={payment.id} className="space-y-4 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white">{formatDate(payment.startDate)} – {formatDate(payment.endDate)}</h3>
                {payment.closedAt && <p className="mt-1 text-xs text-zinc-500">Гэрээ цуцалсан · {formatDateTime(payment.closedAt)}</p>}
              </div>
              <p role="status" className={`rounded-full px-3 py-1 text-xs font-bold ${
                payment.status === 'paid' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : payment.status === 'pending' ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                    : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-200'
              }`}>{statusLabels[payment.status]}</p>
            </div>

            <dl className="grid grid-cols-1 gap-3 rounded-xl bg-zinc-50 p-3 text-sm dark:bg-zinc-950/60 sm:grid-cols-3">
              <div><dt className="text-xs text-zinc-500 dark:text-zinc-400">Гэрээний төлбөр</dt><dd className="font-semibold">{formatTugrik(payment.contractFee)}</dd></div>
              <div><dt className="text-xs text-zinc-500 dark:text-zinc-400">Дэнчин</dt><dd className="font-semibold">{formatTugrik(payment.depositAmount)}</dd></div>
              <div><dt className="text-xs text-zinc-500 dark:text-zinc-400">Нийт дүн</dt><dd className="font-bold tabular-nums">{formatTugrik(payment.totalAmount)}</dd></div>
            </dl>

            <div className="space-y-1 break-words text-sm text-zinc-700 dark:text-zinc-300">
              {payment.paidAt && <p>Баталгаажсан · {payment.paidMethod === 'qpay' ? 'QPay' : 'Банкны шилжүүлэг'} · {formatDateTime(payment.paidAt)}</p>}
              {payment.qpayTransactions.length > 0 && (
                <>
                  <p>QPay гүйлгээ{payment.qpayPaidAt && ` · ${formatDateTime(payment.qpayPaidAt)}`}</p>
                  <ul className="space-y-1">
                    {payment.qpayTransactions.map(({ id, amount }) => <li key={id}>{id} · {formatTugrik(amount)}</li>)}
                  </ul>
                </>
              )}
              {payment.bankConfirmedAt && (
                <p>Банкны шилжүүлэг · {payment.bankConfirmedByName || payment.bankConfirmedBy} · {formatDateTime(payment.bankConfirmedAt)}
                  {payment.bankReference && ` · ${payment.bankReference}`}
                </p>
              )}
              {payment.totalAmount > 0 && <p>Гүйлгээний утга · <span className="font-medium">{payment.bankMemo}</span></p>}
              {open && payment.deliveryStatus === 'sent' && <p>Төлбөрийн имэйл илгээсэн</p>}
              {open && payment.status === 'pending' && payment.deliveryError && (
                <p role="alert" className="text-red-700 dark:text-red-300">{payment.deliveryError}</p>
              )}
              {payment.needsReview && <p className="font-semibold text-amber-800 dark:text-amber-300">QPay болон банкны шилжүүлэг бүртгэгдсэн. Нягтална уу.</p>}
            </div>

            {(canDeliver || canRegisterBank || canCheck) && (
              <div className="flex flex-wrap gap-2">
                {canDeliver && <button type="button" className={buttonStyle} disabled={busy} onClick={() => void runAction(payment.id, 'deliver')}>
                  {payment.deliveryStatus === 'failed' ? 'Төлбөрийн имэйл дахин илгээх' : 'Төлбөрийн имэйл илгээх'}
                </button>}
                {canCheck && <button type="button" className={buttonStyle} disabled={busy} onClick={() => void runAction(payment.id, 'check')}>QPay төлөв шалгах</button>}
                {canRegisterBank && !isConfirming && (
                  <button type="button" className={buttonStyle} disabled={busy} onClick={() => {
                    setReference('');
                    setActionError('');
                    setConfirming(payment.id);
                  }}>
                    {payment.status === 'paid' ? 'Банкны шилжүүлэг нэмж бүртгэх' : 'Төлсөн гэж тэмдэглэх'}
                  </button>
                )}
              </div>
            )}

            {canRegisterBank && isConfirming && (
              <form className="space-y-3 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950/60" onSubmit={(event) => {
                event.preventDefault();
                void runAction(payment.id, 'confirm-bank');
              }}>
                <label className="block text-sm font-medium">
                  Банкны гүйлгээний дугаар (сонголтоор)
                  <input className="mt-1 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900" value={reference} onChange={(event) => setReference(event.target.value)} maxLength={200} disabled={busy} />
                </label>
                <label className="flex items-start gap-2 text-sm">
                  <input className="mt-1" type="checkbox" required disabled={busy} />
                  {formatTugrik(payment.totalAmount)} байгууллагын дансанд орсныг шалгасан.
                </label>
                <div className="flex flex-wrap gap-2">
                  <button className={buttonStyle} type="button" disabled={busy} onClick={() => setConfirming(null)}>Болих</button>
                  <button className="rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white disabled:opacity-50" type="submit" disabled={busy}>Баталгаажуулах</button>
                </div>
              </form>
            )}
          </article>
        );
      })}
    </section>
  );
}
