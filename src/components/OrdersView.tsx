import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Order, OrderStatus, ProductionSchedule, Recipe } from '../types/bakery';
import { exportOrdersToCsv } from '../utils/exportCsv';
import { formatDateIndo } from '../utils/scheduling';

interface OrdersViewProps {
  orders: Order[];
  recipes: Recipe[];
  schedules: ProductionSchedule[];
  onAddOrder: () => void;
  onEditOrder: (order: Order) => void;
  onDeleteOrder: (orderId: string) => void;
  onChangeStatus: (orderId: string, status: OrderStatus) => void;
  onScheduleOrder: (orderId: string) => void;
  onOpenRecipe: (recipeId: string) => void;
}

type StatusFilter = 'Semua' | OrderStatus;

export function OrdersView({
  orders,
  recipes,
  schedules,
  onAddOrder,
  onEditOrder,
  onDeleteOrder,
  onChangeStatus,
  onScheduleOrder,
  onOpenRecipe,
}: OrdersViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('Semua');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [confirmDeleteOrder, setConfirmDeleteOrder] = useState<Order | null>(null);

  const scheduleByOrderId = useMemo(() => {
    const map = new Map<string, ProductionSchedule>();
    for (const s of schedules) {
      map.set(s.orderId, s);
    }
    return map;
  }, [schedules]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders
      .filter((order) => {
        if (statusFilter !== 'Semua' && order.status !== statusFilter) return false;
        if (!q) return true;
        return (
          order.customerName.toLowerCase().includes(q) ||
          order.cakeName.toLowerCase().includes(q) ||
          (order.contactOrNote ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.status === 'Selesai' && b.status !== 'Selesai') return 1;
        if (a.status !== 'Selesai' && b.status === 'Selesai') return -1;
        return `${a.deliveryDate} ${a.deliveryTime}`.localeCompare(
          `${b.deliveryDate} ${b.deliveryTime}`
        );
      });
  }, [orders, searchQuery, statusFilter]);

  const counts = useMemo(() => {
    return {
      Semua: orders.length,
      Menunggu: orders.filter((o) => o.status === 'Menunggu').length,
      Diproses: orders.filter((o) => o.status === 'Diproses').length,
      Selesai: orders.filter((o) => o.status === 'Selesai').length,
    };
  }, [orders]);

  return (
    <div className="space-y-5">
      {/* Toolbar: Search + Status Filter + Add Button */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama pelanggan atau jenis kue..."
              aria-label="Cari pesanan"
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => exportOrdersToCsv(filteredOrders, schedules)}
              disabled={filteredOrders.length === 0}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Ekspor CSV</span>
            </button>
            <button
              type="button"
              onClick={onAddOrder}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Pesanan</span>
            </button>
          </div>
        </div>

        {/* Segmented Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-full sm:w-fit overflow-x-auto">
          {(['Semua', 'Menunggu', 'Diproses', 'Selesai'] as StatusFilter[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab} <span className="font-mono tabular-nums ml-1 text-slate-400">{counts[tab]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Empty State (UC-03 Alternative Flow 2a) */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-base font-semibold text-slate-900">
            {orders.length === 0 ? 'Data pesanan masih kosong' : 'Tidak ada pesanan yang cocok'}
          </p>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            {orders.length === 0
              ? 'Belum ada pesanan pelanggan yang tercatat. Klik tombol Tambah Pesanan untuk mulai mencatat pesanan baru.'
              : 'Coba ubah kata kunci pencarian atau pilih filter status lainnya.'}
          </p>
          {orders.length === 0 && (
            <button
              type="button"
              onClick={onAddOrder}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Pesanan Pertama</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Pelanggan & Sumber</th>
                  <th className="py-3 px-4">Jenis Kue</th>
                  <th className="py-3 px-4 text-right">Jumlah</th>
                  <th className="py-3 px-4">Tanggal Serah / Antar</th>
                  <th className="py-3 px-4">Jadwal Produksi</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredOrders.map((order) => {
                  const sch = scheduleByOrderId.get(order.id);
                  const linkedRecipe = recipes.find((r) => r.id === order.recipeId);
                  return (
                    <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 align-top">
                        <div className="font-medium text-slate-900">{order.customerName}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          <span>{order.source}</span>
                          {order.contactOrNote && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="truncate inline-block max-w-[210px] align-bottom">
                                {order.contactOrNote}
                              </span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <div className="font-medium text-slate-900">{order.cakeName}</div>
                        {!linkedRecipe && (
                          <span className="text-xs text-amber-700">Resep belum tersedia</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 align-top text-right font-mono tabular-nums text-slate-900">
                        {order.quantity} pcs
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <div className="text-slate-900 tabular-nums">
                          {formatDateIndo(order.deliveryDate)}
                        </div>
                        <div className="text-xs font-mono tabular-nums text-slate-500">
                          Pukul {order.deliveryTime}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        {sch ? (
                          <div className="text-xs">
                            <span className="font-medium text-teal-800">Terjadwal</span>
                            <div className="font-mono tabular-nums text-slate-600 mt-0.5">
                              {formatDateIndo(sch.date)} · {sch.startTime}–{sch.endTime}
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onScheduleOrder(order.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 hover:text-amber-900 underline underline-offset-2 cursor-pointer"
                          >
                            <CalendarClock className="w-3.5 h-3.5" />
                            <span>Belum dijadwalkan</span>
                          </button>
                        )}
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <select
                          aria-label={`Ubah status ${order.customerName}`}
                          value={order.status}
                          disabled={order.status === 'Selesai'}
                          onChange={(e) => onChangeStatus(order.id, e.target.value as OrderStatus)}
                          className={`text-xs font-medium px-2.5 py-1.5 rounded-md border focus:outline-none ${
                            order.status === 'Selesai'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 opacity-85 cursor-not-allowed'
                              : order.status === 'Diproses'
                              ? 'bg-teal-50 text-teal-800 border-teal-200 cursor-pointer'
                              : 'bg-slate-50 text-slate-700 border-slate-200 cursor-pointer'
                          }`}
                        >
                          <option value="Menunggu">Menunggu</option>
                          <option value="Diproses">Diproses</option>
                          <option value="Selesai">Selesai</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4 align-top text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            title="Lihat Detail"
                            aria-label={`Lihat detail pesanan ${order.customerName}`}
                            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {order.status !== 'Selesai' && (
                            <button
                              type="button"
                              onClick={() => onEditOrder(order)}
                              title="Ubah Pesanan"
                              aria-label={`Ubah pesanan ${order.customerName}`}
                              className="p-2 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-lg cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteOrder(order)}
                            title="Hapus Pesanan"
                            aria-label={`Hapus pesanan ${order.customerName}`}
                            className="p-2 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile List View */}
          <div className="md:hidden space-y-3">
            {filteredOrders.map((order) => {
              const sch = scheduleByOrderId.get(order.id);
              return (
                <div
                  key={order.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{order.customerName}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {order.source} · <span className="tabular-nums">{formatDateIndo(order.deliveryDate)}</span> ·{' '}
                        <span className="font-mono tabular-nums">{order.deliveryTime}</span>
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium px-2 py-1 rounded ${
                        order.status === 'Selesai'
                          ? 'bg-emerald-50 text-emerald-800'
                          : order.status === 'Diproses'
                          ? 'bg-teal-50 text-teal-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm py-2 border-y border-slate-100">
                    <span className="font-medium text-slate-800">{order.cakeName}</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {order.quantity} pcs
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {sch ? (
                      <span className="text-xs text-teal-800 font-mono tabular-nums">
                        Jadwal: {sch.startTime}–{sch.endTime}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onScheduleOrder(order.id)}
                        className="text-xs font-medium text-amber-700 underline underline-offset-2 cursor-pointer"
                      >
                        Atur Jadwal
                      </button>
                    )}

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
                      >
                        Detail
                      </button>
                      {order.status !== 'Selesai' && (
                        <button
                          type="button"
                          onClick={() => onEditOrder(order)}
                          className="px-2.5 py-1.5 text-xs font-medium text-teal-700 bg-teal-50 rounded-lg cursor-pointer"
                        >
                          Ubah
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteOrder(order)}
                        className="px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 rounded-lg cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Detail Order Modal (UC-03 Lihat Daftar Pesanan - Main Flow 4) */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-xl sm:rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-slate-900">Detail Pesanan</h3>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Pelanggan</dt>
                <dd className="font-medium text-slate-900 text-right">{selectedOrder.customerName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Sumber</dt>
                <dd className="text-slate-900 text-right">{selectedOrder.source}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Jenis Kue</dt>
                <dd className="font-medium text-slate-900 text-right">{selectedOrder.cakeName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Jumlah</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900 text-right">
                  {selectedOrder.quantity} pcs
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Serah / Antar</dt>
                <dd className="tabular-nums text-slate-900 text-right">
                  {formatDateIndo(selectedOrder.deliveryDate)} · {selectedOrder.deliveryTime}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Status</dt>
                <dd className="font-medium text-slate-900 text-right">{selectedOrder.status}</dd>
              </div>
              {selectedOrder.contactOrNote && (
                <div className="pt-2 border-t border-slate-100">
                  <dt className="text-slate-500 text-xs mb-1">Catatan</dt>
                  <dd className="text-slate-800">{selectedOrder.contactOrNote}</dd>
                </div>
              )}
            </dl>

            <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-2 justify-end">
              {selectedOrder.recipeId && (
                <button
                  type="button"
                  onClick={() => {
                    const rid = selectedOrder.recipeId!;
                    setSelectedOrder(null);
                    onOpenRecipe(rid);
                  }}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Lihat Resep Kue
                </button>
              )}
              {!scheduleByOrderId.has(selectedOrder.id) && selectedOrder.status !== 'Selesai' && (
                <button
                  type="button"
                  onClick={() => {
                    const oid = selectedOrder.id;
                    setSelectedOrder(null);
                    onScheduleOrder(oid);
                  }}
                  className="px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                >
                  Jadwalkan Produksi
                </button>
              )}
              {selectedOrder.status !== 'Selesai' && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeStatus(selectedOrder.id, 'Selesai');
                    setSelectedOrder(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Tandai Selesai</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog (UC-02 Kelola Pesanan) */}
      {confirmDeleteOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-sm rounded-xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">Hapus Data Pesanan?</h3>
            <p className="text-sm text-slate-600">
              Pesanan <span className="font-semibold text-slate-900">{confirmDeleteOrder.cakeName}</span> ({confirmDeleteOrder.quantity} pcs) milik{' '}
              <span className="font-semibold text-slate-900">{confirmDeleteOrder.customerName}</span> beserta jadwal produksinya akan dihapus.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOrder(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteOrder(confirmDeleteOrder.id);
                  setConfirmDeleteOrder(null);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
