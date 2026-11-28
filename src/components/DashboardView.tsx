import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Search,
  ShoppingBasket,
} from 'lucide-react';
import { getLocalDateString } from '../data/seedData';
import { NavTab, Order, ProductionSchedule, Recipe } from '../types/bakery';
import { detectScheduleConflicts, formatDateIndo } from '../utils/scheduling';
import { calculateShoppingList } from '../utils/shopping';

interface DashboardViewProps {
  orders: Order[];
  recipes: Recipe[];
  schedules: ProductionSchedule[];
  checkedIngredients: Record<string, boolean>;
  onNavigate: (tab: NavTab) => void;
  onScheduleOrder: (orderId: string) => void;
  onOpenRecipe: (recipeId: string) => void;
}

export function DashboardView({
  orders,
  recipes,
  schedules,
  checkedIngredients,
  onNavigate,
  onScheduleOrder,
  onOpenRecipe,
}: DashboardViewProps) {
  const today = getLocalDateString(0);
  const [quickRecipeQuery, setQuickRecipeQuery] = useState('');

  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== 'Selesai'),
    [orders]
  );

  const scheduledOrderIds = useMemo(
    () => new Set(schedules.map((s) => s.orderId)),
    [schedules]
  );

  const unscheduledOrders = useMemo(
    () => activeOrders.filter((o) => !scheduledOrderIds.has(o.id)),
    [activeOrders, scheduledOrderIds]
  );

  const todaySchedules = useMemo(
    () =>
      schedules
        .filter((s) => s.date === today && orders.some((o) => o.id === s.orderId))
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [schedules, today, orders]
  );

  const shoppingSummary = useMemo(
    () => calculateShoppingList(activeOrders, recipes),
    [activeOrders, recipes]
  );

  const unboughtItemsCount = useMemo(
    () =>
      shoppingSummary.items.filter(
        (item) => !checkedIngredients[`active::${item.key}`]
      ).length,
    [shoppingSummary.items, checkedIngredients]
  );

  const anyScheduleConflicts = useMemo(() => {
    for (const s of schedules) {
      const conflicts = detectScheduleConflicts({
        orderId: s.orderId,
        date: s.date,
        startTime: s.startTime,
        editingScheduleId: s.id,
        orders,
        recipes,
        schedules,
      });
      if (conflicts.length > 0) return true;
    }
    return false;
  }, [schedules, orders, recipes]);

  const matchingQuickRecipes = useMemo(() => {
    const q = quickRecipeQuery.trim().toLowerCase();
    if (!q) return [];
    return recipes.filter((r) => r.name.toLowerCase().includes(q)).slice(0, 5);
  }, [recipes, quickRecipeQuery]);

  const upcomingOrders = useMemo(() => {
    return [...activeOrders]
      .sort((a, b) =>
        `${a.deliveryDate} ${a.deliveryTime}`.localeCompare(`${b.deliveryDate} ${b.deliveryTime}`)
      )
      .slice(0, 5);
  }, [activeOrders]);

  return (
    <div className="space-y-6">
      {/* 4-Column Operational KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigate('pesanan')}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500">Pesanan Aktif</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {activeOrders.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Total {activeOrders.reduce((s, o) => s + o.quantity, 0)} pcs kue
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('jadwal')}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500">Belum Dijadwalkan</p>
          <p
            className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
              unscheduledOrders.length > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {unscheduledOrders.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {unscheduledOrders.length > 0 ? 'Perlu atur jam mulai' : 'Semua sudah terjadwal'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('jadwal')}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500">Produksi Hari Ini</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {todaySchedules.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {anyScheduleConflicts ? 'Ada tahap bentrok' : 'Jadwal aman'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('belanja')}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500">Bahan Perlu Dibeli</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {unboughtItemsCount}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Dari {shoppingSummary.items.length} total bahan
          </p>
        </button>
      </section>

      {/* Quick Recipe Search Bar (T-02 quick access) */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">Cari Cepat Resep Kue</h2>
          <button
            type="button"
            onClick={() => onNavigate('resep')}
            className="text-xs font-medium text-teal-700 hover:underline inline-flex items-center gap-1 cursor-pointer w-fit"
          >
            <span>Lihat semua {recipes.length} resep</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={quickRecipeQuery}
            onChange={(e) => setQuickRecipeQuery(e.target.value)}
            placeholder="Ketik nama kue (mis. Pie Susu, Pastel, Kue Lumpur)..."
            aria-label="Cari cepat resep kue"
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
          />
        </div>
        {quickRecipeQuery.trim() && (
          <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
            {matchingQuickRecipes.length === 0 ? (
              <div className="p-3 text-xs text-slate-500">
                Resep "{quickRecipeQuery}" tidak ditemukan di buku resep digital.
              </div>
            ) : (
              matchingQuickRecipes.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onOpenRecipe(r.id)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 cursor-pointer"
                >
                  <div>
                    <span className="text-sm font-medium text-slate-900">{r.name}</span>
                    <span className="text-xs text-slate-500 ml-2">
                      {r.category} · {r.yieldPcs} pcs
                    </span>
                  </div>
                  <span className="text-xs font-medium text-teal-700">Buka Resep</span>
                </button>
              ))
            )}
          </div>
        )}
      </section>

      {/* Main 2-Column Operational Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Left: Today's Production Schedule & Unscheduled Alert */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Jadwal Produksi Hari Ini
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('jadwal')}
              className="text-xs font-medium text-teal-700 hover:underline cursor-pointer"
            >
              Buka Jadwal Lengkap
            </button>
          </div>

          {anyScheduleConflicts && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>Terdapat tahap produksi yang bertabrakan. Periksa halaman Jadwal Produksi.</span>
            </div>
          )}

          {todaySchedules.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              Belum ada produksi yang dijadwalkan untuk hari ini ({formatDateIndo(today)}).
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {todaySchedules.map((sch) => {
                const order = orders.find((o) => o.id === sch.orderId);
                if (!order) return null;
                return (
                  <li key={sch.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {order.cakeName}{' '}
                        <span className="font-mono tabular-nums font-normal text-slate-500">
                          ({order.quantity} pcs)
                        </span>
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {order.customerName} · Antar pukul {order.deliveryTime}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums font-semibold text-teal-800">
                        <Clock className="w-3.5 h-3.5" />
                        {sch.startTime}–{sch.endTime}
                      </span>
                      <div className="text-[11px] text-slate-500">{order.status}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {unscheduledOrders.length > 0 && (
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <p className="text-xs font-semibold text-amber-800">
                Menunggu Jadwal ({unscheduledOrders.length} pesanan)
              </p>
              <div className="space-y-2">
                {unscheduledOrders.slice(0, 3).map((ord) => (
                  <div
                    key={ord.id}
                    className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {ord.cakeName} ({ord.quantity} pcs)
                      </p>
                      <p className="text-[11px] text-slate-600 truncate">
                        {ord.customerName} · Serah {formatDateIndo(ord.deliveryDate)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onScheduleOrder(ord.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-medium rounded-lg cursor-pointer shrink-0"
                    >
                      <CalendarClock className="w-3.5 h-3.5" />
                      <span>Jadwalkan</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: Upcoming Orders & Quick Shopping Status */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Antrean Pesanan Terdekat
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('pesanan')}
              className="text-xs font-medium text-teal-700 hover:underline cursor-pointer"
            >
              Kelola Semua
            </button>
          </div>

          {upcomingOrders.length === 0 ? (
            <div className="py-4 text-sm text-slate-500 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>Belum ada pesanan aktif saat ini.</span>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {upcomingOrders.map((ord) => (
                <li key={ord.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {ord.customerName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {ord.cakeName} · <span className="font-mono tabular-nums">{ord.quantity} pcs</span> ·{' '}
                      {ord.source}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-medium text-slate-900 tabular-nums">
                      {formatDateIndo(ord.deliveryDate)}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-slate-500">
                      Pukul {ord.deliveryTime}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              <span className="font-semibold text-slate-900">Persiapan Belanja:</span>{' '}
              <span className="font-mono tabular-nums">{unboughtItemsCount}</span> bahan belum ditandai dibeli
            </div>
            <button
              type="button"
              onClick={() => onNavigate('belanja')}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium rounded-lg cursor-pointer shrink-0"
            >
              <ShoppingBasket className="w-3.5 h-3.5" />
              <span>Buka Daftar Belanja</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
