import React, { useState, useEffect, useRef } from 'react';
import { AlertCircle, Search, ChevronLeft, ChevronRight, X, CalendarDays, FileSignature, Eye, ClipboardCheck, Download, Upload, FileSpreadsheet, Trash2 } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Order } from '../types';
import { api } from '../api';
import { ContractReviewDialog } from './admin/ContractReviewDialog';
import { downloadOrdersTemplate, parseOrdersWorkbook } from '../utils/ordersExcel';

const statusLabels: Record<string, string> = {
  active: 'Идэвхтэй',
  inactive: 'Идэвхгүй',
  pending: 'Хүлээгдэж буй',
  cancelled: 'Цуцлагдсан',
};
const statusFilters = { ...statusLabels, 'ending-this-month': 'Энэ сард дуусах гэрээ' };
const statusOptions = Object.keys(statusFilters);
const itemsPerPage = 10;
type OrderPage = { data: Order[]; total: number };

const contractAmountFormatter = new Intl.NumberFormat('mn-MN');
const maxContractTotal = 2_147_483_647;

const statusBadgeClasses: Record<string, string> = {
  active: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-400',
  inactive: 'border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400',
  pending: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-400',
  cancelled: 'border-red-200 bg-red-50 text-red-600 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-400',
};

function getLocalIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addMonthsToIsoDate(value: string, monthsToAdd: number): string {
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return '';

  const targetMonth = new Date(year, month - 1 + monthsToAdd, 1);
  const lastDay = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0).getDate();
  const targetDay = Math.min(day, lastDay);
  const targetYear = targetMonth.getFullYear();
  const targetMonthNumber = String(targetMonth.getMonth() + 1).padStart(2, '0');
  return `${targetYear}-${targetMonthNumber}-${String(targetDay).padStart(2, '0')}`;
}

function formatDateOnly(value?: string): string {
  if (!value) return '—';
  const [year, month, day] = value.slice(0, 10).split('-');
  return year && month && day ? `${year}.${month}.${day}` : value;
}

function isContractEndingWithinOneMonth(order: Order): boolean {
  if (order.status !== 'active' || !order.contractEndDate) return false;
  const [year, month, day] = order.contractEndDate.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return false;

  const endDate = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const oneMonthLater = new Date(today);
  oneMonthLater.setMonth(oneMonthLater.getMonth() + 1);
  return endDate >= today && endDate <= oneMonthLater;
}

function OrderStatus({ status }: { status?: string }) {
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-bold ${statusBadgeClasses[status ?? ''] ?? statusBadgeClasses.inactive}`}>
      {statusLabels[status ?? ''] ?? status ?? 'Тодорхойгүй'}
    </span>
  );
}

export function OrdersView({ onOrderUpdated }: { onOrderUpdated?: () => void }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('search') ?? '';
  const requestedStatus = searchParams.get('status') ?? '';
  const statusFilter = statusOptions.includes(requestedStatus) ? requestedStatus : 'all';
  const requestedPage = Number(searchParams.get('page'));
  const currentPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const [loadVersion, setLoadVersion] = useState(0);
  const [result, setResult] = useState<{ key: string; page: OrderPage | null }>();
  const query = new URLSearchParams({ page: String(currentPage), limit: String(itemsPerPage), search: searchQuery.trim(), status: statusFilter, _refresh: String(loadVersion) });
  const listUrl = `/api/orders?${query}`;
  const requestKey = `${listUrl}:${loadVersion}`;
  const currentResult = result?.key === requestKey ? result : undefined;
  const loading = !currentResult;
  const loadFailed = currentResult?.page === null;
  const serverOrders = currentResult?.page?.data ?? [];
  const totalItems = currentResult?.page?.total ?? 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const visiblePages = Array.from(new Set([1, currentPage - 1, currentPage, currentPage + 1, totalPages]))
    .filter(page => page >= 1 && page <= totalPages).sort((a, b) => a - b);
  const [contractOrder, setContractOrder] = useState<Order | null>(null);
  const [contractForm, setContractForm] = useState({
    startDate: '',
    endDate: '',
    birthDate: '',
    contractFee: '',
    depositAmount: '',
    requestId: '',
  });
  const [contractError, setContractError] = useState('');
  const [savingContract, setSavingContract] = useState(false);
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const reviewTrigger = useRef<HTMLButtonElement>(null);
  const orderSearchInput = useRef<HTMLInputElement>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importStatus, setImportStatus] = useState<'active' | 'inactive'>('active');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importRows, setImportRows] = useState<Record<string, string>[]>([]);
  const [importError, setImportError] = useState('');
  const [importing, setImporting] = useState(false);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [deletingSelected, setDeletingSelected] = useState(false);
  const [bulkDeleteError, setBulkDeleteError] = useState('');
  const currentYear = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Ulaanbaatar' }).format(new Date());
  const deletableOrders = serverOrders.filter(order => order.status === 'inactive' || order.status === 'pending');
  const selectedVisibleCount = deletableOrders.filter(order => selectedOrderIds.includes(order.id)).length;
  const allVisibleSelected = deletableOrders.length > 0 && selectedVisibleCount === deletableOrders.length;

  const orderLocation = (id: string) => ({ pathname: `/orders/${id}`, search: searchParams.toString() });
  const refreshOrders = () => setLoadVersion(version => version + 1);
  const setFilters = (search: string, status: string) => {
    const params = new URLSearchParams(searchParams);
    if (search) params.set('search', search);
    else params.delete('search');
    if (status !== 'all') params.set('status', status);
    else params.delete('status');
    params.delete('page');
    setSearchParams(params, { replace: true });
  };
  const setCurrentPage = (page: number) => {
    const params = new URLSearchParams(searchParams);
    if (page > 1) params.set('page', String(page));
    else params.delete('page');
    setSearchParams(params);
  };

  const closeContractModal = () => {
    setContractOrder(null);
    setContractError('');
  };

  const openContractModal = (order: Order) => {
    const startDate = getLocalIsoDate();
    setContractOrder(order);
    setContractForm({
      startDate,
      endDate: addMonthsToIsoDate(startDate, 6),
      birthDate: order.birthDate?.slice(0, 10) ?? '',
      contractFee: '',
      depositAmount: '',
      requestId: crypto.randomUUID(),
    });
    setContractError('');
  };

  const submitContract = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!contractOrder || savingContract) return;

    if (contractForm.endDate < contractForm.startDate) {
      setContractError('Гэрээний дуусах хугацаа эхлэх хугацаанаас өмнө байж болохгүй.');
      return;
    }

    const contractFee = Number(contractForm.contractFee);
    const depositAmount = Number(contractForm.depositAmount);
    if (!/^\d+$/.test(contractForm.contractFee) || !/^\d+$/.test(contractForm.depositAmount) ||
        contractFee + depositAmount > maxContractTotal) {
      setContractError('Дүн бүрийг 0-ээс багагүй бүхэл төгрөгөөр оруулна уу. Нийлбэр 2,147,483,647 ₮-өөс хэтрэхгүй.');
      return;
    }

    setSavingContract(true);
    setContractError('');
    try {
      const result = await api.put<Order & { emailSent?: boolean }>(`/api/orders/${contractOrder.id}/contract`, {
        ...contractForm, contractFee, depositAmount,
      });
      const orderId = contractOrder.id;
      closeContractModal();
      onOrderUpdated?.();
      navigate(orderLocation(orderId), { state: { fromOrderList: true, activationEmailFailed: result.emailSent === false } });
    } catch (error) {
      setContractError(error instanceof Error ? error.message : 'Гэрээний мэдээлэл хадгалахад алдаа гарлаа.');
    } finally {
      setSavingContract(false);
    }
  };

  const selectImportFile = async (file?: File) => {
    setImportFile(file ?? null);
    setImportRows([]);
    setImportError('');
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      setImportError('Зөвхөн .xlsx өргөтгөлтэй Excel файл оруулна уу.');
      return;
    }
    try {
      const rows = await parseOrdersWorkbook(file);
      if (!rows.length) throw new Error('Файлд импортлох мөр алга байна.');
      setImportRows(rows);
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Excel файлыг уншиж чадсангүй.');
    }
  };

  const submitImport = async () => {
    if (!importRows.length || importing) return;
    setImporting(true);
    setImportError('');
    try {
      const result = await api.post<{ imported: number; reusedUsers?: number; updatedOrders?: number }>('/api/orders/import', { status: importStatus, rows: importRows });
      setImportOpen(false);
      setImportFile(null);
      setImportRows([]);
      refreshOrders();
      onOrderUpdated?.();
      window.alert(`${result.imported} мөрийг импортоллоо. Шинэчилсэн айлын хэрэглэгч: ${result.reusedUsers ?? 0}. Шинэчилсэн захиалга: ${result.updatedOrders ?? 0}.`);
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Импорт хийхэд алдаа гарлаа.');
    } finally {
      setImporting(false);
    }
  };

  const toggleOrderSelection = (id: string, checked: boolean) => {
    setSelectedOrderIds(current => checked ? [...new Set([...current, id])] : current.filter(item => item !== id));
    setBulkDeleteError('');
  };

  const deleteSelectedOrders = async () => {
    if (!selectedOrderIds.length || deletingSelected) return;
    const confirmed = window.confirm(`Сонгосон ${selectedOrderIds.length} идэвхгүй/хүлээгдэж буй захиалгыг устгах уу? Энэ үйлдлийг буцаах боломжгүй.`);
    if (!confirmed) return;
    setDeletingSelected(true);
    setBulkDeleteError('');
    try {
      const result = await api.post<{ deleted: number }>('/api/orders/bulk-delete', { ids: selectedOrderIds });
      setSelectedOrderIds([]);
      refreshOrders();
      onOrderUpdated?.();
      window.alert(`${result.deleted} захиалгыг устгалаа.`);
    } catch (error) {
      setBulkDeleteError(error instanceof Error ? error.message : 'Сонгосон захиалгыг устгаж чадсангүй.');
    } finally {
      setDeletingSelected(false);
    }
  };

  useEffect(() => {
    if (!contractOrder) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !savingContract) closeContractModal();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [contractOrder, savingContract]);

  useEffect(() => {
    let current = true;
    const timer = window.setTimeout(async () => {
      try {
        const page = await api.get<OrderPage>(listUrl);
        if (!Array.isArray(page.data) || !Number.isSafeInteger(page.total)) throw new Error('Invalid order list');
        if (current) setResult({ key: requestKey, page });
      } catch {
        if (current) setResult({ key: requestKey, page: null });
      }
    }, 250);

    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [listUrl, requestKey]);

  const renderOrderActions = (order: Order) => {
    const active = order.status === 'active';
    const ContractIcon = active ? ClipboardCheck : FileSignature;
    return (
      <div className="flex flex-wrap items-center gap-2 xl:flex-nowrap xl:justify-end">
        <Link
          to={orderLocation(order.id)}
          state={{ fromOrderList: true }}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-3 text-sm font-bold text-white transition-colors hover:bg-primary-hover xl:min-h-9 xl:bg-zinc-50 xl:text-zinc-700 xl:hover:bg-zinc-100 xl:dark:bg-zinc-800 xl:dark:text-zinc-200 xl:dark:hover:bg-zinc-700"
        >
          <Eye size={16} aria-hidden="true" /> Дэлгэрэнгүй
        </Link>
        <button
          type="button"
          onClick={event => {
            if (active) {
              reviewTrigger.current = event.currentTarget;
              setReviewOrder(order);
            } else openContractModal(order);
          }}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-zinc-200 px-3 text-sm font-bold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 xl:order-first xl:min-h-9"
        >
          <ContractIcon size={16} aria-hidden="true" /> {active ? 'Гэрээ дүгнэх' : 'Гэрээ хийх'}
        </button>
      </div>
    );
  };

  return (
    <div className="min-w-0 rounded-3xl border border-zinc-200/60 bg-white p-4 shadow-soft sm:p-6 lg:p-8 dark:border-zinc-800/50 dark:bg-zinc-900/50">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-black tracking-tight text-zinc-900 dark:text-white">Захиалга</h1>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={downloadOrdersTemplate}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-zinc-200 px-3 text-sm font-bold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          ><Download size={16} aria-hidden="true" /> Excel загвар</button>
          <button
            type="button"
            onClick={() => { setImportOpen(true); setImportError(''); }}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-zinc-200 px-3 text-sm font-bold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          ><Upload size={16} aria-hidden="true" /> Excel импорт</button>
        </div>
      </header>

      <div className="mb-4 grid gap-2 sm:flex sm:flex-wrap sm:items-center">
        <div className="relative min-w-0 sm:w-72">
          <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            ref={orderSearchInput}
            type="search"
            aria-label="Захиалга хайх"
            value={searchQuery}
            onChange={event => setFilters(event.target.value, statusFilter)}
            placeholder="Нэр, утас, имэйлээр хайх"
            className="min-h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-10 pr-3 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
          />
        </div>
        <select
          aria-label="Захиалгын төлөв"
          value={statusFilter}
          onChange={event => setFilters(searchQuery, event.target.value)}
          className="min-h-11 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
        >
          <option value="all">Бүх төлөв</option>
          {statusOptions.map(status => <option key={status} value={status}>{statusFilters[status]}</option>)}
        </select>
        {(searchQuery || statusFilter !== 'all') && (
          <button type="button" onClick={() => setFilters('', 'all')} className="min-h-11 justify-self-start rounded-xl px-3 text-sm font-semibold text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800">
            Шүүлтүүр цэвэрлэх
          </button>
        )}
      </div>

      {loading && (
        <div role="status" className="flex items-center justify-center gap-3 rounded-2xl border border-zinc-200 py-16 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
          <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-primary/20 border-t-primary motion-reduce:animate-none" />
          Захиалга ачаалж байна…
        </div>
      )}
      {loadFailed && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/60 dark:bg-red-950/30">
          <p role="alert" className="flex items-center gap-2 text-sm font-semibold text-red-800 dark:text-red-200">
            <AlertCircle size={18} aria-hidden="true" className="shrink-0" /> Захиалгын жагсаалтыг ачаалж чадсангүй.
          </p>
          <button type="button" onClick={refreshOrders} className="mt-3 min-h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-bold text-red-800 hover:bg-red-100 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
            Дахин оролдох
          </button>
        </div>
      )}
      {currentResult?.page && (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-sm text-zinc-600 dark:text-zinc-300">Нийт илэрц: {totalItems}</p>
            {deletableOrders.length > 0 && <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 px-3 text-sm font-bold text-zinc-700 dark:border-zinc-700 dark:text-zinc-200"><input type="checkbox" checked={allVisibleSelected} onChange={event => { const checked = event.target.checked; setSelectedOrderIds(current => checked ? [...new Set([...current, ...deletableOrders.map(order => order.id)])] : current.filter(id => !deletableOrders.some(order => order.id === id))); setBulkDeleteError(''); }} className="size-4 accent-primary" />Энэ хуудсын устгаж болохыг сонгох</label>}
          </div>
          {(selectedOrderIds.length > 0 || bulkDeleteError) && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-3"><p className="text-sm font-bold text-zinc-700 dark:text-zinc-200">{selectedOrderIds.length} захиалга сонгосон</p><button type="button" onClick={() => void deleteSelectedOrders()} disabled={!selectedOrderIds.length || deletingSelected} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-black text-white hover:bg-red-700 disabled:opacity-50"><Trash2 size={16} />{deletingSelected ? 'Устгаж байна…' : 'Сонгосныг устгах'}</button>{bulkDeleteError && <p role="alert" className="w-full text-sm font-semibold text-red-600">{bulkDeleteError}</p>}</div>}
          {serverOrders.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 px-4 py-12 text-center text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
              {totalItems > 0 ? 'Энэ хуудсанд захиалга алга.' : searchQuery || statusFilter !== 'all' ? 'Хайлт, шүүлтүүрт тохирох захиалга олдсонгүй.' : 'Захиалга бүртгэгдээгүй байна.'}
              {currentPage > 1 && (
                <button type="button" onClick={() => setCurrentPage(1)} className="mx-auto mt-3 block min-h-11 rounded-xl border border-zinc-200 px-4 font-bold dark:border-zinc-700">Эхний хуудас</button>
              )}
            </div>
          ) : (
            <>
              <ul aria-label="Захиалгын жагсаалт" className="grid gap-3 md:grid-cols-2 xl:hidden">
                {serverOrders.map(order => (
                  <li key={order.id} className={`min-w-0 rounded-2xl border p-4 ${isContractEndingWithinOneMonth(order) ? 'border-amber-200 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/20' : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900'}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-3"><input type="checkbox" aria-label={`${order.firstName || order.lastName || 'Нэргүй'} захиалгыг сонгох`} disabled={order.status !== 'inactive' && order.status !== 'pending'} checked={selectedOrderIds.includes(order.id)} onChange={event => toggleOrderSelection(order.id, event.target.checked)} className="mt-1 size-4 shrink-0 accent-primary disabled:opacity-30" /><h2 className="min-w-0 break-words font-bold text-zinc-900 dark:text-white">
                        {[order.lastName, order.firstName].filter(Boolean).join(' ') || 'Нэргүй захиалагч'}
                      </h2></div>
                      <OrderStatus status={order.status} />
                    </div>
                    <dl className="mb-4 mt-3 grid grid-cols-2 gap-3 text-sm">
                      <div className="min-w-0">
                        <dt className="text-xs text-zinc-600 dark:text-zinc-400">Утас</dt>
                        <dd className="mt-1 break-words font-medium text-zinc-900 dark:text-zinc-100">{order.phone || '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-zinc-600 dark:text-zinc-400">Гэрээ дуусах</dt>
                        <dd className="mt-1 font-medium text-zinc-900 dark:text-zinc-100">{formatDateOnly(order.contractEndDate)}</dd>
                      </div>
                    </dl>
                    {renderOrderActions(order)}
                  </li>
                ))}
              </ul>
              <div className="hidden overflow-x-auto rounded-2xl border border-zinc-200 xl:block dark:border-zinc-800">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800 transition-colors">
                    <tr>
                      <th className="px-4 py-3 font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap"><span className="sr-only">Сонгох</span></th>
                      <th className="px-4 py-3 font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Төлөв</th>
                      <th className="px-4 py-3 font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap text-right">Үйлдэл</th>
                      <th className="px-4 py-3 font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Овог</th>
                      <th className="px-4 py-3 font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Нэр</th>
                      <th className="px-4 py-3 font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Утас</th>
                      <th className="px-4 py-3 font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Имэйл</th>
                      <th className="px-4 py-3 font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Төрсөн өдөр</th>
                      <th className="px-4 py-3 font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Гэрээ эхлэх</th>
                      <th className="px-4 py-3 font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Гэрээ дуусах</th>
                      <th className="px-4 py-3 font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Үүсгэсэн</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {serverOrders.map(o => (
                      <tr key={o.id} className={isContractEndingWithinOneMonth(o) ? 'bg-amber-50/80 dark:bg-amber-950/20' : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/30'}>
                        <td className="px-4 py-3"><input type="checkbox" aria-label={`${o.firstName || o.lastName || 'Нэргүй'} захиалгыг сонгох`} disabled={o.status !== 'inactive' && o.status !== 'pending'} checked={selectedOrderIds.includes(o.id)} onChange={event => toggleOrderSelection(o.id, event.target.checked)} className="size-4 accent-primary disabled:opacity-30" /></td>
                        <td className="whitespace-nowrap px-4 py-3"><OrderStatus status={o.status} /></td>
                        <td className="whitespace-nowrap px-4 py-3">{renderOrderActions(o)}</td>
                        <td className="px-4 py-3 text-zinc-800 dark:text-zinc-200 max-w-[120px] truncate font-bold">{o.lastName ?? '—'}</td>
                        <td className="px-4 py-3 text-zinc-800 dark:text-zinc-200 max-w-[120px] truncate font-bold">{o.firstName ?? '—'}</td>
                        <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400 max-w-[120px] truncate">{o.phone ?? '—'}</td>
                        <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400 max-w-[160px] truncate" title={o.email}>{o.email ?? '—'}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-xs font-semibold text-zinc-600 dark:text-zinc-400">{formatDateOnly(o.birthDate)}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-xs font-semibold text-zinc-600 dark:text-zinc-400">{formatDateOnly(o.contractStartDate)}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-xs font-bold text-zinc-800 dark:text-zinc-200">{formatDateOnly(o.contractEndDate)}</td>
                        <td className="px-4 py-3 text-zinc-500 dark:text-zinc-500 text-xs whitespace-nowrap">
                          {o.createdAt ? new Date(o.createdAt).toLocaleString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}

      {serverOrders.length > 0 && totalPages > 1 && (
        <nav aria-label="Захиалгын хуудас" className="mt-5 flex items-center justify-between gap-2 text-sm text-zinc-600 dark:text-zinc-300">
          <button type="button" aria-label="Өмнөх хуудас" disabled={currentPage <= 1} onClick={() => setCurrentPage(currentPage - 1)} className="flex size-11 items-center justify-center rounded-xl border border-zinc-200 hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800">
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <p className="sm:hidden">Хуудас {currentPage} / {totalPages}</p>
          <div className="hidden items-center gap-1 sm:flex">
            {visiblePages.map((page, index) => (
              <React.Fragment key={page}>
                {page - visiblePages[index - 1] > 1 && <span className="px-1" aria-hidden="true">…</span>}
                <button type="button" aria-label={`${page}-р хуудас`} aria-current={page === currentPage ? 'page' : undefined} onClick={() => { if (page !== currentPage) setCurrentPage(page); }} className="size-10 rounded-lg font-semibold hover:bg-zinc-100 aria-[current=page]:bg-primary aria-[current=page]:text-white dark:hover:bg-zinc-800">
                  {page}
                </button>
              </React.Fragment>
            ))}
          </div>
          <button type="button" aria-label="Дараах хуудас" disabled={currentPage >= totalPages} onClick={() => setCurrentPage(currentPage + 1)} className="flex size-11 items-center justify-center rounded-xl border border-zinc-200 hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800">
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </nav>
      )}

      {contractOrder && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !savingContract) closeContractModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contract-modal-title"
            className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-3xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div className="flex items-start justify-between border-b border-zinc-100 p-6 dark:border-zinc-800">
              <div>
                <h3 id="contract-modal-title" className="text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
                  Гэрээ хийх
                </h3>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                  {[contractOrder.lastName, contractOrder.firstName].filter(Boolean).join(' ') || 'Захиалагч'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeContractModal}
                disabled={savingContract}
                aria-label="Хаах"
                className="rounded-xl p-2 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={submitContract}>
              <div className="space-y-5 p-6">
                <div>
                  <label htmlFor="contract-birth-date" className="mb-2 block text-xs font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Төрсөн өдөр
                  </label>
                  <div className="relative">
                    <CalendarDays className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-zinc-400" />
                    <input
                      id="contract-birth-date"
                      type="date"
                      required
                      max={getLocalIsoDate()}
                      value={contractForm.birthDate}
                      onChange={(e) => setContractForm((form) => ({ ...form, birthDate: e.target.value }))}
                      className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-3.5 pl-12 pr-4 font-bold text-zinc-900 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contract-start-date" className="mb-2 block text-xs font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Гэрээ эхлэх
                    </label>
                    <input
                      id="contract-start-date"
                      type="date"
                      required
                      value={contractForm.startDate}
                      onChange={(e) => {
                        const startDate = e.target.value;
                        setContractForm((form) => ({
                          ...form,
                          startDate,
                          endDate: addMonthsToIsoDate(startDate, 6),
                        }));
                        setContractError('');
                      }}
                      className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3.5 font-bold text-zinc-900 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="contract-end-date" className="mb-2 block text-xs font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Гэрээ дуусах
                    </label>
                    <input
                      id="contract-end-date"
                      type="date"
                      required
                      min={contractForm.startDate || undefined}
                      value={contractForm.endDate}
                      onChange={(e) => {
                        setContractForm((form) => ({ ...form, endDate: e.target.value }));
                        setContractError('');
                      }}
                      className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3.5 font-bold text-zinc-900 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {([
                    ['contractFee', 'Гэрээний төлбөр'],
                    ['depositAmount', 'Дэнчин'],
                  ] as const).map(([field, label]) => (
                    <div key={field}>
                      <label htmlFor={field} className="mb-2 block text-xs font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        {label}
                      </label>
                      <div className="relative">
                        <input
                          id={field}
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]+"
                          placeholder="0"
                          required
                          maxLength={10}
                          value={contractForm[field]}
                          onChange={(event) => {
                            const amount = event.target.value;
                            setContractForm((form) => ({ ...form, [field]: amount }));
                            setContractError('');
                          }}
                          className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3.5 pr-10 font-bold text-zinc-900 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
                        />
                        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-zinc-500">₮</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-3 rounded-2xl bg-zinc-50 px-4 py-3 text-sm font-bold text-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
                  <span>Нийт төлөх дүн</span>
                  <output htmlFor="contractFee depositAmount" className="tabular-nums">
                    {/^[0-9]*$/.test(contractForm.contractFee) && /^[0-9]*$/.test(contractForm.depositAmount)
                      ? `${contractAmountFormatter.format(Number(contractForm.contractFee) + Number(contractForm.depositAmount))} ₮`
                      : '—'}
                  </output>
                </div>

                {contractError && (
                  <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600 dark:bg-red-950/30 dark:text-red-400">
                    {contractError}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t border-zinc-100 bg-zinc-50/60 p-6 dark:border-zinc-800 dark:bg-zinc-900/40">
                <button
                  type="button"
                  onClick={closeContractModal}
                  disabled={savingContract}
                  className="rounded-xl border border-zinc-200 px-5 py-3 text-sm font-black text-zinc-600 transition-colors hover:bg-white dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  Болих
                </button>
                <button
                  type="submit"
                  disabled={savingContract}
                  className="rounded-xl bg-primary px-6 py-3 text-sm font-black text-white shadow-lg shadow-primary/20 transition-all hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingContract ? 'Хадгалж байна...' : 'Үргэлжлүүлэх'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {importOpen && (
        <div className="fixed inset-0 z-[115] flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !importing) setImportOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="order-import-title" className="w-full max-w-xl overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex items-start justify-between border-b border-zinc-100 p-6 dark:border-zinc-800">
              <div>
                <h3 id="order-import-title" className="text-2xl font-black tracking-tight text-zinc-900 dark:text-white">Excel импорт</h3>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Загвар бөглөж, захиалагчдыг бөөнөөр бүртгэнэ.</p>
              </div>
              <button type="button" onClick={() => setImportOpen(false)} disabled={importing} aria-label="Хаах" className="rounded-xl p-2 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"><X size={20} /></button>
            </div>
            <div className="space-y-5 p-6">
              <div>
                <label htmlFor="orders-import-status" className="mb-2 block text-xs font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Импортлох төлөв</label>
                <select id="orders-import-status" value={importStatus} onChange={(event) => setImportStatus(event.target.value as 'active' | 'inactive')} className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm font-bold text-zinc-900 outline-none focus:border-primary dark:border-zinc-700 dark:bg-zinc-900 dark:text-white">
                  <option value="active">Идэвхтэй</option><option value="inactive">Идэвхгүй</option>
                </select>
              </div>
              <label htmlFor="orders-import-file" className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50 px-5 py-8 text-center transition-colors hover:border-primary/50 hover:bg-primary/5 dark:border-zinc-700 dark:bg-zinc-900/50">
                <FileSpreadsheet size={30} className="mb-3 text-primary" />
                <span className="text-sm font-black text-zinc-800 dark:text-zinc-100">{importFile?.name ?? 'Excel файл сонгох (.xlsx)'}</span>
                <span className="mt-1 text-xs text-zinc-500">Татсан загварын баганын нэрийг өөрчлөхгүй байна уу.</span>
                <input id="orders-import-file" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" onChange={(event) => void selectImportFile(event.target.files?.[0])} />
              </label>
              {importRows.length > 0 && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400">{importRows.length} мөр бэлэн. Мөр бүрээр хэрэглэгч, захиалга үүсгэнэ. Нууц үг: Happy{currentYear}</p>}
              {importError && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600 dark:bg-red-950/30 dark:text-red-400">{importError}</p>}
            </div>
            <div className="flex justify-end gap-3 border-t border-zinc-100 bg-zinc-50/60 p-6 dark:border-zinc-800 dark:bg-zinc-900/40">
              <button type="button" onClick={() => setImportOpen(false)} disabled={importing} className="rounded-xl border border-zinc-200 px-5 py-3 text-sm font-black text-zinc-600 hover:bg-white dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800">Болих</button>
              <button type="button" onClick={() => void submitImport()} disabled={!importRows.length || importing} className="rounded-xl bg-primary px-6 py-3 text-sm font-black text-white shadow-lg shadow-primary/20 hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50">{importing ? 'Импортолж байна...' : 'Үргэлжлүүлэх'}</button>
            </div>
          </div>
        </div>
      )}

      {reviewOrder && (
        <ContractReviewDialog
          order={reviewOrder}
          onClose={() => {
            setReviewOrder(null);
            if (reviewTrigger.current?.getClientRects().length) reviewTrigger.current.focus();
            else orderSearchInput.current?.focus();
          }}
          onCancelled={() => {
            setReviewOrder(null);
            orderSearchInput.current?.focus();
            refreshOrders();
            onOrderUpdated?.();
          }}
        />
      )}
    </div>
  );
}
