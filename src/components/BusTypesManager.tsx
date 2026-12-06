import React, { useState } from 'react';
import {
  Bus,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  RotateCcw,
  Search,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import { BusTypeItem } from '../types';

interface BusTypesManagerProps {
  busTypes: BusTypeItem[];
  currentJenisBus: string;
  onAdd: (name: string) => { ok: boolean; message?: string };
  onUpdate: (id: string, newName: string) => { ok: boolean; message?: string };
  onDelete: (id: string) => void;
  onMove: (id: string, direction: 'up' | 'down') => void;
  onResetDefault: () => void;
  onSelectForReceipt: (name: string) => void;
  onBackToEditor: () => void;
}

export const BusTypesManager: React.FC<BusTypesManagerProps> = ({
  busTypes,
  currentJenisBus,
  onAdd,
  onUpdate,
  onDelete,
  onMove,
  onResetDefault,
  onSelectForReceipt,
  onBackToEditor,
}) => {
  const [newName, setNewName] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onAdd(newName);
    if (!res.ok) {
      setAddError(res.message || 'Gagal menambah jenis bus');
      return;
    }
    setNewName('');
    setAddError(null);
  };

  const startEdit = (item: BusTypeItem) => {
    setEditingId(item.id);
    setEditingValue(item.name);
    setEditError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingValue('');
    setEditError(null);
  };

  const commitEdit = (id: string) => {
    const res = onUpdate(id, editingValue);
    if (!res.ok) {
      setEditError(res.message || 'Gagal memperbarui jenis bus');
      return;
    }
    setEditingId(null);
    setEditingValue('');
    setEditError(null);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = normalizedQuery
    ? busTypes.filter((b) => b.name.toLowerCase().includes(normalizedQuery))
    : busTypes;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      {/* Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Bus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Kelola Saran Jenis Bus
              </h2>
              <p className="text-xs text-slate-500">
                Tambah, ubah, urutkan, atau hapus daftar jenis bus. Tersimpan otomatis di browser Anda masing-masing.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetDefault}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Default
            </button>
            <button
              type="button"
              onClick={onBackToEditor}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali ke Kuitansi
            </button>
          </div>
        </div>

        {/* Create Form */}
        <form onSubmit={handleAddSubmit} className="mt-4">
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Tambah Jenis Bus Baru
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                if (addError) setAddError(null);
              }}
              placeholder="Contoh: 47 Seats Super High Deck / 31 Seats Medium VIP"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-800"
            >
              <Plus className="h-4 w-4" />
              Tambah Saran
            </button>
          </div>
          {addError && (
            <p className="mt-1.5 text-xs font-medium text-red-600">{addError}</p>
          )}
        </form>
      </div>

      {/* List Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-800">
              Daftar Saran Tersimpan
            </h3>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
              {busTypes.length} item
            </span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari jenis bus..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-700 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-10 text-center">
            <Bus className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            <p className="text-sm font-semibold text-slate-600">
              {busTypes.length === 0
                ? 'Belum ada saran jenis bus'
                : 'Tidak ada jenis bus yang cocok dengan pencarian'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {busTypes.length === 0
                ? 'Tambahkan jenis bus baru di atas atau klik Reset Default.'
                : 'Coba kata kunci lain.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {filtered.map((item, idx) => {
              const isEditing = editingId === item.id;
              const isActive =
                currentJenisBus.trim().toLowerCase() ===
                item.name.trim().toLowerCase();
              const actualIndex = busTypes.findIndex((b) => b.id === item.id);

              return (
                <div
                  key={item.id}
                  className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition ${
                    isActive ? 'bg-emerald-50/60' : 'hover:bg-slate-50'
                  }`}
                >
                  {isEditing ? (
                    <div className="flex flex-1 flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editingValue}
                          autoFocus
                          onChange={(e) => {
                            setEditingValue(e.target.value);
                            if (editError) setEditError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              commitEdit(item.id);
                            } else if (e.key === 'Escape') {
                              cancelEdit();
                            }
                          }}
                          className="min-w-0 flex-1 rounded-lg border border-emerald-500 bg-white px-3 py-1.5 text-sm focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => commitEdit(item.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          <X className="h-3.5 w-3.5" />
                          Batal
                        </button>
                      </div>
                      {editError && (
                        <p className="text-xs font-medium text-red-600">
                          {editError}
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[11px] font-bold text-slate-500">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-semibold text-slate-800">
                              {item.name}
                            </span>
                            {isActive && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                <CheckCircle2 className="h-3 w-3" />
                                Dipakai
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {!normalizedQuery && (
                          <>
                            <button
                              type="button"
                              onClick={() => onMove(item.id, 'up')}
                              disabled={actualIndex === 0}
                              title="Geser ke atas"
                              className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onMove(item.id, 'down')}
                              disabled={actualIndex === busTypes.length - 1}
                              title="Geser ke bawah"
                              className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectForReceipt(item.name)}
                          className="cursor-pointer rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                        >
                          Pakai
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          title="Ubah nama jenis bus"
                          className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item.id)}
                          title="Hapus saran jenis bus"
                          className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
