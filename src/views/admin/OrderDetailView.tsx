import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Briefcase, CalendarClock, CheckCircle2, Home, Phone, UserRound, UsersRound } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api';
import { Order } from '../../types';
import { ContractPayments } from './ContractPayments';

type DetailItem = {
  label: string;
  value?: React.ReactNode;
  wide?: boolean;
};

const emptyValue = '—';

function formatValue(value: unknown): string {
  if (value == null || value === '') return emptyValue;
  return String(value);
}

function formatDate(value?: string): string {
  if (!value) return emptyValue;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function formatDateOnly(value?: string): string {
  if (!value) return emptyValue;
  const [year, month, day] = value.slice(0, 10).split('-');
  return year && month && day ? `${year}.${month}.${day}` : value;
}

function statusLabel(status?: string): string {
  switch (status) {
    case 'active':
      return 'Идэвхтэй';
    case 'inactive':
      return 'Идэвхгүй';
    case 'pending':
      return 'Хүлээгдэж буй';
    case 'cancelled':
      return 'Цуцлагдсан';
    default:
      return status || 'Тодорхойгүй';
  }
}

function statusClass(status?: string): string {
  switch (status) {
    case 'active':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-300';
    case 'inactive':
      return 'border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';
    case 'cancelled':
      return 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-300';
    default:
      return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-900/20 dark:text-amber-300';
  }
}

function DetailCard({ title, icon, items }: { title: string; icon: React.ReactNode; items: DetailItem[] }) {
  return (
    <section className="rounded-3xl border border-zinc-200/70 bg-white p-6 shadow-sm transition-colors dark:border-zinc-800 dark:bg-zinc-900/60">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          {icon}
        </div>
        <h2 className="text-sm font-black uppercase tracking-widest text-zinc-900 dark:text-white">{title}</h2>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map((item) => (
          <div
            key={item.label}
            className={`rounded-2xl bg-zinc-50 p-4 transition-colors dark:bg-zinc-950/60 ${item.wide ? 'md:col-span-2' : ''}`}
          >
            <p className="mb-1 text-[10px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500">{item.label}</p>
            <div className="break-words text-sm font-semibold leading-6 text-zinc-800 dark:text-zinc-200">{item.value ?? emptyValue}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function OrderDetailView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { state, search } = useLocation();
  const returnToOrders = () => {
    if (state?.fromOrderList === true || state?.fromAssignments === true) void navigate(-1);
    else void navigate({ pathname: '/orders', search }, { replace: true });
  };
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadOrder() {
      if (!id) {
        setError('Захиалгын ID олдсонгүй.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const data = await api.get<Order>(`/api/orders/${id}`);
        if (!cancelled) setOrder(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Захиалга уншихад алдаа гарлаа.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadOrder();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const sections = useMemo(() => {
    if (!order) return null;

    return {
      customer: [
        { label: 'Овог', value: formatValue(order.lastName) },
        { label: 'Нэр', value: formatValue(order.firstName) },
        { label: 'Регистр', value: formatValue(order.register) },
        { label: 'Имэйл', value: formatValue(order.email) },
        { label: 'Утас', value: formatValue(order.phone) },
        { label: '2-р утас', value: formatValue(order.secondPhone) },
      ],
      household: [
        { label: 'Гэр бүлийн тоо', value: formatValue(order.familyCount) },
        { label: 'Хүүхдийн нас', value: formatValue(order.childrenAge) },
        { label: 'Гэрийн хэмжээ', value: formatValue(order.houseSize) },
        { label: 'Хаяг', value: formatValue(order.address), wide: true },
        { label: 'Гэр бүлийн тухай', value: formatValue(order.aboutFamily), wide: true },
      ],
      service: [
        { label: 'Ажил', value: formatValue(order.job) },
        { label: 'Төрөл', value: formatValue(order.typeIs) },
        { label: 'Өмнөх туршлага', value: formatValue(order.beforeAbout) },
        { label: 'Эзэгтэй эсэх', value: formatValue(order.ezegteiIs) },
        { label: 'Шашин', value: formatValue(order.religion) },
        { label: 'Гэрийн ажил эсэх', value: formatValue(order.homeWorkIs) },
        { label: 'Хоол чадвар эсэх', value: formatValue(order.cookIs) },
        { label: 'Мэдээлэл авсан суваг', value: formatValue(order.getInfo) },
        { label: 'Тавигдах шаардлага', value: formatValue(order.requires), wide: true },
      ],
      meta: [
        { label: 'ID', value: <span className="font-mono text-xs">{order.id}</span>, wide: true },
        { label: 'Үүсгэсэн', value: formatDate(order.createdAt) },
        { label: 'Шинэчлэгдсэн', value: formatDate(order.updatedAt) },
      ],
      contract: [
        { label: 'Төрсөн өдөр', value: formatDateOnly(order.birthDate) },
        { label: 'Гэрээ эхлэх', value: formatDateOnly(order.contractStartDate) },
        { label: 'Гэрээ дуусах', value: formatDateOnly(order.contractEndDate) },
      ],
    };
  }, [order]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-zinc-400">
          <div className="size-12 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
          <p className="text-xs font-black uppercase tracking-widest">Захиалга уншиж байна...</p>
        </div>
      </div>
    );
  }

  if (error || !order || !sections) {
    return (
      <div className="rounded-3xl border border-red-100 bg-red-50 p-8 text-red-700 dark:border-red-900/30 dark:bg-red-900/10 dark:text-red-300">
        <button
          type="button"
          onClick={returnToOrders}
          className="mb-6 inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-xs font-black uppercase tracking-widest text-zinc-700 shadow-sm transition hover:bg-zinc-50 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          <ArrowLeft size={16} />
          Буцах
        </button>
        <h1 className="text-xl font-black">Захиалга олдсонгүй</h1>
        <p className="mt-2 text-sm font-semibold opacity-80">{error || 'Дэлгэрэнгүй мэдээлэл унших боломжгүй байна.'}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-zinc-200/70 bg-white p-6 shadow-soft transition-colors dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={returnToOrders}
              className="inline-flex w-fit items-center gap-2 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-xs font-black uppercase tracking-widest text-zinc-600 transition hover:border-primary/30 hover:bg-primary/5 hover:text-primary dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              <ArrowLeft size={16} />
              Буцах
            </button>
            <div>
              <p className="mb-2 text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400">Захиалгын дэлгэрэнгүй</p>
              <h1 className="text-2xl font-black tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
                {formatValue(order.lastName)} {formatValue(order.firstName)}
              </h1>
            </div>
          </div>

          <div className={`inline-flex w-fit items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-black uppercase tracking-widest ${statusClass(order.status)}`}>
            <CheckCircle2 size={16} />
            {statusLabel(order.status)}
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-zinc-200/70 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="flex shrink-0 items-center gap-3 lg:min-w-52">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <CalendarClock size={18} />
            </div>
            <div>
              <h2 className="text-xs font-black uppercase tracking-widest text-zinc-900 dark:text-white">Гэрээний мэдээлэл</h2>
              <p className="mt-0.5 text-[10px] font-semibold text-zinc-400">Хугацаа ба төрсөн өдөр</p>
            </div>
          </div>

          <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-3">
            {sections.contract.map((item, index) => (
              <div
                key={item.label}
                className={`rounded-xl border px-3.5 py-2.5 ${
                  index === 2
                    ? 'border-primary/15 bg-primary/5'
                    : 'border-zinc-100 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/60'
                }`}
              >
                <p className="text-[9px] font-black uppercase tracking-wider text-zinc-400 dark:text-zinc-500">{item.label}</p>
                <p className={`mt-1 text-sm font-black ${index === 2 ? 'text-primary' : 'text-zinc-800 dark:text-zinc-200'}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ContractPayments orderId={order.id} orderStatus={order.status} activationEmailFailed={state?.activationEmailFailed === true} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <DetailCard title="Захиалагчийн мэдээлэл" icon={<UserRound size={20} />} items={sections.customer} />
        <DetailCard title="Холбоо барих" icon={<Phone size={20} />} items={[
          { label: 'Утас', value: formatValue(order.phone) },
          { label: '2-р утас', value: formatValue(order.secondPhone) },
          { label: 'Имэйл', value: (
            order.email
              ? <a className="text-primary hover:underline" href={`mailto:${order.email}`}>{order.email}</a>
              : emptyValue
          ), wide: true },
        ]} />
      </div>

      <DetailCard title="Гэр бүлийн мэдээлэл" icon={<UsersRound size={20} />} items={sections.household} />
      <DetailCard title="Үйлчилгээний шаардлага" icon={<Briefcase size={20} />} items={sections.service} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <DetailCard title="Системийн мэдээлэл" icon={<CalendarClock size={20} />} items={sections.meta} />
        <DetailCard title="Хаяг ба гэрийн нөхцөл" icon={<Home size={20} />} items={[
          { label: 'Хаяг', value: formatValue(order.address), wide: true },
          { label: 'Гэрийн хэмжээ', value: formatValue(order.houseSize) },
          { label: 'Гэр бүлийн тоо', value: formatValue(order.familyCount) },
        ]} />
      </div>
    </div>
  );
}
