import React, { useEffect, useState } from 'react';
import { AlertTriangle, Plus, Trash2, X } from 'lucide-react';
import { CakeCategory, Ingredient, Recipe, RecipeStep } from '../types/bakery';

interface RecipeFormModalProps {
  isOpen: boolean;
  editingRecipe: Recipe | null;
  initialCakeName?: string;
  onClose: () => void;
  onSave: (data: Omit<Recipe, 'id' | 'updatedAt'>, editingId?: string) => void;
}

export function RecipeFormModal({
  isOpen,
  editingRecipe,
  initialCakeName,
  onClose,
  onSave,
}: RecipeFormModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<CakeCategory>('Kue Basah');
  const [yieldPcs, setYieldPcs] = useState('25');
  const [notes, setNotes] = useState('');
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [steps, setSteps] = useState<RecipeStep[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingRecipe) {
      setName(editingRecipe.name);
      setCategory(editingRecipe.category);
      setYieldPcs(String(editingRecipe.yieldPcs));
      setNotes(editingRecipe.notes ?? '');
      setIngredients(editingRecipe.ingredients.map((i) => ({ ...i })));
      setSteps(editingRecipe.steps.map((s) => ({ ...s })));
    } else {
      setName(initialCakeName ?? '');
      setCategory('Kue Basah');
      setYieldPcs('25');
      setNotes('');
      setIngredients([
        { id: `ing-${Date.now()}-1`, name: '', amount: 250, unit: 'gr' },
      ]);
      setSteps([
        {
          id: `stp-${Date.now()}-1`,
          order: 1,
          title: '',
          instruction: '',
          durationMinutes: 20,
          cannotMultitask: false,
        },
      ]);
    }
    setErrorMsg('');
  }, [isOpen, editingRecipe, initialCakeName]);

  if (!isOpen) return null;

  const handleAddIngredient = () => {
    setIngredients((prev) => [
      ...prev,
      { id: `ing-${Date.now()}-${prev.length}`, name: '', amount: 100, unit: 'gr' },
    ]);
  };

  const handleRemoveIngredient = (id: string) => {
    if (ingredients.length <= 1) return;
    setIngredients((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddStep = () => {
    setSteps((prev) => [
      ...prev,
      {
        id: `stp-${Date.now()}-${prev.length}`,
        order: prev.length + 1,
        title: '',
        instruction: '',
        durationMinutes: 15,
        cannotMultitask: false,
      },
    ]);
  };

  const handleRemoveStep = (id: string) => {
    if (steps.length <= 1) return;
    setSteps((prev) =>
      prev
        .filter((s) => s.id !== id)
        .map((s, idx) => ({ ...s, order: idx + 1 }))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const yieldNum = Number(yieldPcs);

    if (!trimmedName) {
      setErrorMsg('Nama kue wajib diisi.');
      return;
    }
    if (!yieldPcs || Number.isNaN(yieldNum) || yieldNum <= 0) {
      setErrorMsg('Hasil per resep (pcs) harus lebih dari 0.');
      return;
    }

    const validIngredients = ingredients.filter(
      (i) => i.name.trim() !== '' && Number(i.amount) > 0 && i.unit.trim() !== ''
    );
    if (validIngredients.length === 0) {
      setErrorMsg('Minimal harus ada 1 bahan baku lengkap dengan takaran dan satuan.');
      return;
    }

    const validSteps = steps.filter(
      (s) => (s.title.trim() !== '' || s.instruction.trim() !== '') && Number(s.durationMinutes) > 0
    );
    if (validSteps.length === 0) {
      setErrorMsg('Minimal harus ada 1 langkah pembuatan lengkap dengan durasi menit.');
      return;
    }

    onSave(
      {
        name: trimmedName,
        category,
        yieldPcs: Math.round(yieldNum),
        notes: notes.trim() || undefined,
        ingredients: validIngredients.map((i) => ({
          ...i,
          name: i.name.trim(),
          amount: Number(i.amount),
          unit: i.unit.trim(),
        })),
        steps: validSteps.map((s, idx) => ({
          ...s,
          order: idx + 1,
          title: s.title.trim() || `Tahap ${idx + 1}`,
          instruction: s.instruction.trim() || s.title.trim(),
          durationMinutes: Math.max(1, Math.round(Number(s.durationMinutes))),
        })),
      },
      editingRecipe?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-modal-title"
    >
      <div className="bg-white w-full sm:max-w-2xl rounded-t-xl sm:rounded-xl border border-stone-200 max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
          <h2 id="recipe-modal-title" className="text-base font-semibold text-stone-900">
            {editingRecipe ? `Ubah Resep: ${editingRecipe.name}` : 'Tambah Resep Kue Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form resep"
            className="p-2 text-stone-500 hover:text-stone-900 rounded-lg hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-6 overflow-y-auto" noValidate>
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Basic Recipe Info */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="recipe-name" className="block text-sm font-medium text-stone-700 mb-1">
                Nama Kue <span className="text-red-600">*</span>
              </label>
              <input
                id="recipe-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Pie Susu"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-700/20"
              />
            </div>

            <div>
              <label htmlFor="recipe-cat" className="block text-sm font-medium text-stone-700 mb-1">
                Kategori
              </label>
              <select
                id="recipe-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as CakeCategory)}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-700/20"
              >
                <option value="Kue Basah">Kue Basah</option>
                <option value="Kue Kering">Kue Kering</option>
                <option value="Kue Bolu">Kue Bolu</option>
              </select>
            </div>

            <div>
              <label htmlFor="recipe-yield" className="block text-sm font-medium text-stone-700 mb-1">
                Hasil (pcs) <span className="text-red-600">*</span>
              </label>
              <input
                id="recipe-yield"
                type="number"
                min={1}
                value={yieldPcs}
                onChange={(e) => setYieldPcs(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-700/20"
              />
            </div>
          </div>

          {/* Ingredients Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-stone-900">Bahan & Takaran</h3>
                <p className="text-xs text-stone-500">Takaran untuk 1 resep ({yieldPcs || 0} pcs)</p>
              </div>
              <button
                type="button"
                onClick={handleAddIngredient}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Bahan</span>
              </button>
            </div>

            <div className="space-y-2">
              {ingredients.map((ing, index) => (
                <div key={ing.id} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-6">
                    <input
                      type="text"
                      aria-label={`Nama bahan ${index + 1}`}
                      value={ing.name}
                      onChange={(e) =>
                        setIngredients((prev) =>
                          prev.map((item) =>
                            item.id === ing.id ? { ...item, name: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Nama bahan (mis. Tepung terigu)"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700"
                    />
                  </div>
                  <div className="col-span-3">
                    <input
                      type="number"
                      min={0.1}
                      step="any"
                      aria-label={`Jumlah bahan ${index + 1}`}
                      value={ing.amount}
                      onChange={(e) =>
                        setIngredients((prev) =>
                          prev.map((item) =>
                            item.id === ing.id
                              ? { ...item, amount: Number(e.target.value) }
                              : item
                          )
                        )
                      }
                      placeholder="Jumlah"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="text"
                      aria-label={`Satuan bahan ${index + 1}`}
                      value={ing.unit}
                      onChange={(e) =>
                        setIngredients((prev) =>
                          prev.map((item) =>
                            item.id === ing.id ? { ...item, unit: e.target.value } : item
                          )
                        )
                      }
                      placeholder="gr/ml"
                      className="w-full px-2.5 py-2 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700"
                    />
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleRemoveIngredient(ing.id)}
                      disabled={ingredients.length <= 1}
                      aria-label="Hapus bahan"
                      className="p-2 text-stone-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Steps & Duration Section (FR-08) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-stone-900">Langkah Pembuatan & Durasi</h3>
                <p className="text-xs text-stone-500">
                  Tandai tahap yang tidak dapat disambi agar jadwal produksi otomatis mencegah bentrok.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddStep}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-lg cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Tahap</span>
              </button>
            </div>

            <div className="space-y-3">
              {steps.map((step, index) => (
                <div
                  key={step.id}
                  className="p-3.5 rounded-lg border border-stone-200 bg-stone-50/70 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-stone-700 font-mono tabular-nums">
                      Tahap {index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveStep(step.id)}
                      disabled={steps.length <= 1}
                      className="text-xs text-stone-500 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                    >
                      Hapus tahap
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        value={step.title}
                        onChange={(e) =>
                          setSteps((prev) =>
                            prev.map((s) =>
                              s.id === step.id ? { ...s, title: e.target.value } : s
                            )
                          )
                        }
                        placeholder="Judul tahap (mis. Panggang di oven)"
                        className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        aria-label={`Durasi tahap ${index + 1} (menit)`}
                        value={step.durationMinutes}
                        onChange={(e) =>
                          setSteps((prev) =>
                            prev.map((s) =>
                              s.id === step.id
                                ? { ...s, durationMinutes: Number(e.target.value) }
                                : s
                            )
                          )
                        }
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700"
                      />
                      <span className="text-xs text-stone-500 shrink-0">menit</span>
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={step.instruction}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((s) =>
                          s.id === step.id ? { ...s, instruction: e.target.value } : s
                        )
                      )
                    }
                    placeholder="Keterangan cara pengerjaan..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700"
                  />

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={step.cannotMultitask}
                      onChange={(e) =>
                        setSteps((prev) =>
                          prev.map((s) =>
                            s.id === step.id
                              ? { ...s, cannotMultitask: e.target.checked }
                              : s
                          )
                        )
                      }
                      className="w-4 h-4 rounded border-stone-300 text-amber-600 focus:ring-amber-600"
                    />
                    <span className={step.cannotMultitask ? 'text-amber-800 font-semibold' : ''}>
                      Tahap ini tidak dapat disambi (butuh fokus penuh)
                    </span>
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="recipe-notes" className="block text-sm font-medium text-stone-700 mb-1">
              Catatan Dapur (Opsional)
            </label>
            <textarea
              id="recipe-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tips suhu oven, takaran loyang, atau catatan khusus..."
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium text-white bg-rose-700 hover:bg-rose-800 rounded-lg cursor-pointer"
            >
              {editingRecipe ? 'Simpan Perubahan' : 'Simpan Resep'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
