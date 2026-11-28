import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getLocalDateString } from '../data/seedData';
import { Order, OrderSource, OrderStatus, Recipe } from '../types/bakery';

interface OrderFormModalProps {
  isOpen: boolean;
  editingOrder: Order | null;
  recipes: Recipe[];
  onClose: () => void;
  onSave: (data: Omit<Order, 'id' | 'createdAt'>, editingId?: string) => void;
}

interface FormErrors {
  customerName?: string;
  cakeName?: string;
  quantity?: string;
  deliveryDate?: string;
  deliveryTime?: string;
}

export function OrderFormModal({
  isOpen,
  editingOrder,
  recipes,
  onClose,
  onSave,
}: OrderFormModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [source, setSource] = useState<OrderSource>('WhatsApp');
  const [recipeId, setRecipeId] = useState<string>('');
  const [customCakeName, setCustomCakeName] = useState('');
  const [quantity, setQuantity] = useState('25');
  const [deliveryDate, setDeliveryDate] = useState(getLocalDateString(0));
  const [deliveryTime, setDeliveryTime] = useState('09:00');
  const [contactOrNote, setContactOrNote] = useState('');
  const [status, setStatus] = useState<OrderStatus>('Menunggu');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    if (editingOrder) {
      setCustomerName(editingOrder.customerName);
      setSource(editingOrder.source);
      setRecipeId(editingOrder.recipeId ?? (recipes.some((r) => r.name === editingOrder.cakeName) ? recipes.find((r) => r.name === editingOrder.cakeName)!.id : '__custom__'));
      setCustomCakeName(editingOrder.recipeId ? '' : editingOrder.cakeName);
      setQuantity(String(editingOrder.quantity));
      setDeliveryDate(editingOrder.deliveryDate);
      setDeliveryTime(editingOrder.deliveryTime);
      setContactOrNote(editingOrder.contactOrNote ?? '');
      setStatus(editingOrder.status);
    } else {
      setCustomerName('');
      setSource('WhatsApp');
      setRecipeId(recipes[0]?.id ?? '__custom__');
      setCustomCakeName('');
      setQuantity('25');
      setDeliveryDate(getLocalDateString(0));
      setDeliveryTime('09:00');
      setContactOrNote('');
      setStatus('Menunggu');
    }
    setErrors({});
  }, [isOpen, editingOrder, recipes]);

  if (!isOpen) return null;

  const isCustomCake = recipeId === '__custom__' || recipes.length === 0;
  const selectedRecipe = recipes.find((r) => r.id === recipeId);
  const resolvedCakeName = isCustomCake ? customCakeName.trim() : selectedRecipe?.name ?? '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    if (!customerName.trim()) {
      nextErrors.customerName = 'Nama pelanggan wajib diisi.';
    }
    if (!resolvedCakeName) {
      nextErrors.cakeName = 'Jenis kue wajib dipilih atau diisi.';
    }
    const qtyNum = Number(quantity);
    if (!quantity || Number.isNaN(qtyNum) || qtyNum <= 0) {
      nextErrors.quantity = 'Jumlah pesanan harus lebih dari 0 pcs.';
    }
    if (!deliveryDate) {
      nextErrors.deliveryDate = 'Tanggal serah/antar wajib diisi.';
    }
    if (!deliveryTime) {
      nextErrors.deliveryTime = 'Jam serah/antar wajib diisi.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave(
      {
        customerName: customerName.trim(),
        source,
        recipeId: isCustomCake ? undefined : selectedRecipe?.id,
        cakeName: resolvedCakeName,
        quantity: Math.round(qtyNum),
        deliveryDate,
        deliveryTime,
        contactOrNote: contactOrNote.trim() || undefined,
        status,
      },
      editingOrder?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
    >
      <div className="bg-white w-full sm:max-w-lg rounded-t-xl sm:rounded-xl border border-slate-200 max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="order-modal-title" className="text-base font-semibold text-slate-900">
            {editingOrder ? 'Ubah Data Pesanan' : 'Tambah Pesanan Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form pesanan"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto" noValidate>
          <div>
            <label htmlFor="order-customer" className="block text-sm font-medium text-slate-700 mb-1">
              Nama Pelanggan / Warung <span className="text-red-600">*</span>
            </label>
            <input
              id="order-customer"
              type="text"
              value={customerName}
              onChange={(e) => {
                setCustomerName(e.target.value);
                if (errors.customerName) setErrors((prev) => ({ ...prev, customerName: undefined }));
              }}
              placeholder="Contoh: Ibu Sari / Warung Mpok Lilis"
              className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/20 ${
                errors.customerName ? 'border-red-500 focus:border-red-600' : 'border-slate-300 focus:border-teal-700'
              }`}
            />
            {errors.customerName && (
              <p className="mt-1 text-xs text-red-600">{errors.customerName}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="order-source" className="block text-sm font-medium text-slate-700 mb-1">
                Sumber Pesanan
              </label>
              <select
                id="order-source"
                value={source}
                onChange={(e) => setSource(e.target.value as OrderSource)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Datang Langsung">Datang Langsung</option>
                <option value="Titipan Warung">Titipan Warung</option>
              </select>
            </div>

            <div>
              <label htmlFor="order-status" className="block text-sm font-medium text-slate-700 mb-1">
                Status Pengerjaan
              </label>
              <select
                id="order-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
              >
                <option value="Menunggu">Menunggu</option>
                <option value="Diproses">Diproses</option>
                <option value="Selesai">Selesai</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="order-recipe" className="block text-sm font-medium text-slate-700 mb-1">
                Jenis Kue <span className="text-red-600">*</span>
              </label>
              <select
                id="order-recipe"
                value={recipeId}
                onChange={(e) => {
                  setRecipeId(e.target.value);
                  if (errors.cakeName) setErrors((prev) => ({ ...prev, cakeName: undefined }));
                }}
                className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/20 ${
                  errors.cakeName ? 'border-red-500' : 'border-slate-300 focus:border-teal-700'
                }`}
              >
                {recipes.map((recipe) => (
                  <option key={recipe.id} value={recipe.id}>
                    {recipe.name} ({recipe.category})
                  </option>
                ))}
                <option value="__custom__">+ Tulis nama kue lain (belum ada di resep)</option>
              </select>
            </div>

            <div>
              <label htmlFor="order-qty" className="block text-sm font-medium text-slate-700 mb-1">
                Jumlah (pcs) <span className="text-red-600">*</span>
              </label>
              <input
                id="order-qty"
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => {
                  setQuantity(e.target.value);
                  if (errors.quantity) setErrors((prev) => ({ ...prev, quantity: undefined }));
                }}
                className={`w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/20 ${
                  errors.quantity ? 'border-red-500' : 'border-slate-300 focus:border-teal-700'
                }`}
              />
              {errors.quantity && <p className="mt-1 text-xs text-red-600">{errors.quantity}</p>}
            </div>
          </div>

          {isCustomCake && (
            <div>
              <label htmlFor="order-custom-cake" className="block text-sm font-medium text-slate-700 mb-1">
                Nama Kue Lainnya <span className="text-red-600">*</span>
              </label>
              <input
                id="order-custom-cake"
                type="text"
                value={customCakeName}
                onChange={(e) => {
                  setCustomCakeName(e.target.value);
                  if (errors.cakeName) setErrors((prev) => ({ ...prev, cakeName: undefined }));
                }}
                placeholder="Contoh: Lemper Ayam / Risoles Mayo"
                className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/20 ${
                  errors.cakeName ? 'border-red-500' : 'border-slate-300 focus:border-teal-700'
                }`}
              />
              <p className="mt-1 text-xs text-amber-700">
                Catatan: Kue ini belum terhubung ke resep digital. Anda dapat menambahkan resepnya nanti di menu Resep Kue.
              </p>
            </div>
          )}
          {errors.cakeName && <p className="text-xs text-red-600">{errors.cakeName}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="order-date" className="block text-sm font-medium text-slate-700 mb-1">
                Tanggal Serah / Antar <span className="text-red-600">*</span>
              </label>
              <input
                id="order-date"
                type="date"
                value={deliveryDate}
                onChange={(e) => {
                  setDeliveryDate(e.target.value);
                  if (errors.deliveryDate) setErrors((prev) => ({ ...prev, deliveryDate: undefined }));
                }}
                className={`w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/20 ${
                  errors.deliveryDate ? 'border-red-500' : 'border-slate-300 focus:border-teal-700'
                }`}
              />
              {errors.deliveryDate && (
                <p className="mt-1 text-xs text-red-600">{errors.deliveryDate}</p>
              )}
            </div>

            <div>
              <label htmlFor="order-time" className="block text-sm font-medium text-slate-700 mb-1">
                Jam Serah / Antar <span className="text-red-600">*</span>
              </label>
              <input
                id="order-time"
                type="time"
                value={deliveryTime}
                onChange={(e) => {
                  setDeliveryTime(e.target.value);
                  if (errors.deliveryTime) setErrors((prev) => ({ ...prev, deliveryTime: undefined }));
                }}
                className={`w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/20 ${
                  errors.deliveryTime ? 'border-red-500' : 'border-slate-300 focus:border-teal-700'
                }`}
              />
              {errors.deliveryTime && (
                <p className="mt-1 text-xs text-red-600">{errors.deliveryTime}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="order-note" className="block text-sm font-medium text-slate-700 mb-1">
              Catatan Pengambilan / Pesanan (Opsional)
            </label>
            <textarea
              id="order-note"
              rows={2}
              value={contactOrNote}
              onChange={(e) => setContactOrNote(e.target.value)}
              placeholder="Contoh: Diantar ke rumah / diambil jam 10 pagi / tanpa kismis"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
            >
              {editingOrder ? 'Simpan Perubahan' : 'Simpan Pesanan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
