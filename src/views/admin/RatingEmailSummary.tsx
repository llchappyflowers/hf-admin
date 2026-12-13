import React, { useEffect, useRef, useState } from 'react';
import { CalendarClock, ChevronRight, Eye, Mail, Send, X } from 'lucide-react';
import { api } from '../../api';

type Summary = {
  month: string;
  sentHouseholds: number;
  lastSentAt: string | null;
  nextRunAt: string | null;
  nextHouseholds: number | null;
};

type RatingEmailList = {
  month?: string;
  nextRunAt?: string | null;
  households: { id: string; name: string; email?: string; sentAt?: string[] }[];
};

type RatingEmailListKind = 'sent' | 'upcoming';

type RatingEmailPreview = {
  from: { name: string; address: string };
  to: string;
  subject: string;
  html: string;
};

const ulaanbaatarTime = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Ulaanbaatar', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function RatingEmailDialog({ title, subtitle, wide, onClose, children }: {
  title: string;
  subtitle?: string;
  wide?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  function close() {
    dialog.current?.close();
    onClose();
  }

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="rating-email-dialog-title"
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}
      className={`m-auto w-[calc(100%-2rem)] overflow-hidden rounded-2xl bg-white text-zinc-900 shadow-2xl backdrop:bg-zinc-950/50 dark:bg-zinc-900 dark:text-zinc-100 ${wide ? 'max-w-3xl' : 'max-w-xl'}`}
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800 sm:px-6 sm:py-4">
          <div>
            <h3 id="rating-email-dialog-title" className="text-lg font-semibold">{title}</h3>
            {subtitle && <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{subtitle}</p>}
          </div>
          <button type="button" onClick={close} aria-label="Хаах" className="rounded-lg p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto">{children}</div>
      </div>
    </dialog>
  );
}

function RatingEmailListDialog({ kind, onClose }: { kind: RatingEmailListKind; onClose: () => void }) {
  const [result, setResult] = useState<RatingEmailList | null>(null);
  const [failed, setFailed] = useState(false);
  const upcoming = kind === 'upcoming';
  const title = upcoming ? 'Имэйл хүлээн авахаар тооцоолсон айлууд' : 'Имэйл илгээсэн айлууд';
  const empty = upcoming ? 'Хүлээн авахаар тооцоолсон айл алга.' : 'Энэ сард илгээсэн бүртгэл алга.';

  useEffect(() => {
    let cancelled = false;
    const request = upcoming
      ? api.get<{ upcoming: RatingEmailList }>('/api/rating-emails/summary?include=upcoming').then(data => data.upcoming)
      : api.get<RatingEmailList>('/api/rating-emails/sent');
    request
      .then(data => { if (!cancelled) setResult(data); })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [upcoming]);

  const period = upcoming
    ? (result?.nextRunAt ? ulaanbaatarTime.format(new Date(result.nextRunAt)) : 'Хуваарь идэвхгүй')
    : result?.month;

  return (
    <RatingEmailDialog
      title={title}
      subtitle={result ? `${period} · ${result.households.length} айл · Улаанбаатарын цагаар` : undefined}
      onClose={onClose}
    >
      {failed ? <p role="alert" className="p-4 text-sm text-rose-700 dark:text-rose-300">Жагсаалтыг уншиж чадсангүй.</p> :
        !result ? <p role="status" className="p-4 text-sm text-zinc-600 dark:text-zinc-400">Жагсаалтыг уншиж байна…</p> :
        result.households.length === 0 ? <p className="p-4 text-sm text-zinc-600 dark:text-zinc-400">{empty}</p> : (
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-zinc-50 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              <tr>
                <th scope="col" className="px-4 py-3 sm:px-6">Айл</th>
                {!upcoming && <th scope="col" className="w-1/2 px-4 py-3 sm:px-6">Илгээсэн огноо, цаг</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {result.households.map(household => (
                <tr key={household.id}>
                  <th scope="row" className="break-words px-4 py-3 align-top font-medium sm:px-6">
                    {household.name || 'Нэр бүртгээгүй'}
                    {upcoming && household.email && (
                      <span className="mt-0.5 block text-xs font-normal text-zinc-600 [overflow-wrap:anywhere] dark:text-zinc-400">
                        {household.email}
                      </span>
                    )}
                  </th>
                  {!upcoming && (
                    <td className="space-y-1 px-4 py-3 align-top tabular-nums sm:px-6">
                      {household.sentAt?.map((date, index) => (
                        <time key={`${date}-${index}`} dateTime={date} className="block">
                          {ulaanbaatarTime.format(new Date(date))}
                        </time>
                      ))}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
    </RatingEmailDialog>
  );
}

function RatingEmailPreviewDialog({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState<RatingEmailPreview | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.get<RatingEmailPreview>('/api/rating-emails/preview')
      .then(data => { if (!cancelled) setEmail(data); })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, []);

  return (
    <RatingEmailDialog title="Үнэлгээний имэйл загвар" subtitle="Жишээ өгөгдөл" wide onClose={onClose}>
      {failed ? <p role="alert" className="p-4 text-sm text-rose-700 dark:text-rose-300">Имэйлийн загварыг уншиж чадсангүй.</p> :
        !email ? <p role="status" className="p-4 text-sm text-zinc-600 dark:text-zinc-400">Загварыг уншиж байна…</p> : (
          <div className="flex h-[min(42rem,65dvh)] flex-col">
            <dl className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 border-b border-zinc-200 px-4 py-3 text-sm dark:border-zinc-800 sm:px-6">
              <dt className="text-zinc-600 dark:text-zinc-400">Гарчиг</dt>
              <dd className="font-semibold">{email.subject}</dd>
              <dt className="text-zinc-600 dark:text-zinc-400">Илгээгч</dt>
              <dd className="break-words">{email.from.name}{email.from.address && ` <${email.from.address}>`}</dd>
              <dt className="text-zinc-600 dark:text-zinc-400">Хүлээн авагч</dt>
              <dd className="break-words">{email.to}</dd>
            </dl>
            <iframe
              title="Илгээх имэйлийн агуулга"
              sandbox=""
              srcDoc={`<!doctype html>
                <html lang="mn">
                  <head>
                    <meta charset="utf-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1">
                    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
                  </head>
                  <body>${email.html}</body>
                </html>`}
              className="min-h-0 w-full flex-1 bg-white"
            />
          </div>
        )}
    </RatingEmailDialog>
  );
}

export function RatingEmailSummary() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [failed, setFailed] = useState(false);
  const [activeDialog, setActiveDialog] = useState<RatingEmailListKind | 'preview' | null>(null);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const result = await api.get<Summary>('/api/rating-emails/summary');
        if (!cancelled) { setSummary(result); setFailed(false); }
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) timer = setTimeout(refresh, 60000);
      }
    }
    void refresh();
    return () => { cancelled = true; clearTimeout(timer); };
  }, []);

  return (
    <section aria-labelledby="rating-email-title" className="border-t border-zinc-200 p-4 dark:border-zinc-800 @sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300">
            <Mail size={17} aria-hidden="true" />
          </span>
          <h3 id="rating-email-title" className="font-semibold text-zinc-900 dark:text-white">Сар бүрийн үнэлгээний имэйл</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {summary && !failed && <span className="text-xs text-zinc-600 dark:text-zinc-400">Улаанбаатарын цагаар</span>}
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setActiveDialog('preview')}
            className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Eye size={16} aria-hidden="true" />
            Имэйл загвар харах
          </button>
        </div>
      </div>
      {failed ? <p role="alert" className="mt-3 text-sm text-rose-700 dark:text-rose-300">Имэйлийн төлөвийг уншиж чадсангүй.</p> :
        !summary ? <p role="status" className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">Төлөвийг уншиж байна…</p> : (
          <div className="mt-4 grid gap-3 @xl:grid-cols-2">
            <section aria-labelledby="rating-email-month-title" className="min-w-0 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 dark:border-zinc-800 dark:bg-zinc-800/40 @sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <h4 id="rating-email-month-title" className="flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  <Send size={15} aria-hidden="true" className="shrink-0 text-zinc-500 dark:text-zinc-400" />
                  Энэ сарын илгээлт
                </h4>
                <span className="text-xs tabular-nums text-zinc-600 dark:text-zinc-400">{summary.month}</span>
              </div>
              <div className="mt-2">
                {summary.sentHouseholds ? (
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => setActiveDialog('sent')}
                    className="inline-flex min-h-8 items-center gap-2 rounded-md text-lg font-semibold tracking-tight text-rose-700 underline decoration-rose-300 underline-offset-4 hover:text-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:text-rose-300 dark:hover:text-rose-200"
                  >
                    {summary.sentHouseholds} айлд илгээсэн
                    <ChevronRight size={16} aria-hidden="true" className="shrink-0" />
                  </button>
                ) : (
                  <p className="flex min-h-8 items-center font-semibold text-zinc-900 dark:text-zinc-100">Илгээсэн бүртгэл алга</p>
                )}
              </div>
              {summary.lastSentAt && (
                <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-zinc-600 dark:text-zinc-400">
                  Сүүлд илгээсэн
                  <time dateTime={summary.lastSentAt} className="font-medium tabular-nums text-zinc-700 dark:text-zinc-300">
                    {ulaanbaatarTime.format(new Date(summary.lastSentAt))}
                  </time>
                </p>
              )}
            </section>
            <section aria-labelledby="rating-email-next-title" className="min-w-0 rounded-xl border border-blue-100 bg-blue-50/60 p-3.5 dark:border-blue-400/20 dark:bg-blue-400/5 @sm:p-4">
              <h4 id="rating-email-next-title" className="flex items-center gap-2 text-sm font-medium text-blue-800 dark:text-blue-300">
                <CalendarClock size={16} aria-hidden="true" className="shrink-0" />
                Дараагийн илгээлт
              </h4>
              <p className="mt-2 flex min-h-8 items-center text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                {summary.nextRunAt ? (
                  <time dateTime={summary.nextRunAt} className="tabular-nums">{ulaanbaatarTime.format(new Date(summary.nextRunAt))}</time>
                ) : 'Хуваарь идэвхгүй'}
              </p>
              {summary.nextHouseholds != null && (
                <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    aria-label={`Хүлээн авахаар тооцоолсон ${summary.nextHouseholds} айлын жагсаалт`}
                    onClick={() => setActiveDialog('upcoming')}
                    className="inline-flex min-h-6 items-center gap-1 rounded font-semibold tabular-nums text-blue-800 underline underline-offset-2 hover:text-blue-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:text-blue-300 dark:hover:text-blue-100"
                  >
                    {summary.nextHouseholds} айл
                    <ChevronRight size={13} aria-hidden="true" />
                  </button>
                  хүлээн авахаар тооцоолсон
                </p>
              )}
            </section>
          </div>
        )}
      {activeDialog === 'preview' ? <RatingEmailPreviewDialog onClose={() => setActiveDialog(null)} /> :
        activeDialog && <RatingEmailListDialog kind={activeDialog} onClose={() => setActiveDialog(null)} />}
    </section>
  );
}
