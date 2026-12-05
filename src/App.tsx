import { useEffect, useState } from 'react';
import {
  FileDown,
  FileText,
  RotateCcw,
  Save,
  Trash2,
  Calendar,
  Maximize2,
  Minimize2,
  CheckCircle2,
  History,
  Eraser,
  Lock,
  Menu,
  X,
  Eye,
  PenSquare,
} from 'lucide-react';
import {
  DEFAULT_RECEIPT_DATA,
  ReceiptData,
  SavedReceiptItem,
  formatDateAndTimeToPakai,
  formatDateToDDMMYYYY,
  formatThousandDots,
  getEffectiveFilename,
} from './types';
import { ReceiptPreview } from './components/ReceiptPreview';
import { PinGate } from './components/PinGate';
import { downloadAsPdf } from './lib/exportPdf';
import { downloadAsDocx } from './lib/exportDocx';

const STORAGE_KEY_HISTORY = 'kuitansi_bigbird_history_v1';
const STORAGE_KEY_DRAFT = 'kuitansi_bigbird_draft_v1';
const SESSION_KEY_UNLOCKED = 'kuitansi_bigbird_unlocked_v1';

const BUS_PRESETS = [
  '54 Seats High Deck',
  '44 Seats Bigbird',
  '35 Seats Medium',
  '25 Seats Executive',
  '14 Seats Hiace Commuter',
  '12 Seats Goldenbird',
];

export function App() {
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY_UNLOCKED) === 'true';
    } catch {
      return false;
    }
  });

  const [data, setData] = useState<ReceiptData>(() => {
    try {
      const savedDraft = localStorage.getItem(STORAGE_KEY_DRAFT);
      if (savedDraft) {
        return { ...DEFAULT_RECEIPT_DATA, ...JSON.parse(savedDraft) };
      }
    } catch {
      // ignore localStorage read errors
    }
    return DEFAULT_RECEIPT_DATA;
  });

  const [history, setHistory] = useState<SavedReceiptItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [showFullA4, setShowFullA4] = useState(false);
  const [mobileView, setMobileView] = useState<'form' | 'preview'>('form');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pakaiIsoDate, setPakaiIsoDate] = useState('2026-12-12');
  const [pakaiTime, setPakaiTime] = useState('06:00');
  const [tanggalIsoDate, setTanggalIsoDate] = useState('2026-12-12');
  const [busyAction, setBusyAction] = useState<'pdf' | 'docx' | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_DRAFT, JSON.stringify(data));
    } catch {
      // ignore quota errors
    }
  }, [data]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const updateField = <K extends keyof ReceiptData>(
    key: K,
    value: ReceiptData[K]
  ) => {
    setData((prev) => ({ ...prev, [key]: value }));
  };

  const handleAmountChange = (raw: string) => {
    const formatted = formatThousandDots(raw);
    updateField('amountNumber', formatted);
  };

  const handlePakaiPickerChange = (newDate: string, newTime: string) => {
    setPakaiIsoDate(newDate);
    setPakaiTime(newTime);
    if (newDate) {
      updateField('tglJamPakai', formatDateAndTimeToPakai(newDate, newTime));
    }
  };

  const handleTanggalPickerChange = (newDate: string) => {
    setTanggalIsoDate(newDate);
    if (newDate) {
      updateField('tanggal', formatDateToDDMMYYYY(newDate));
    }
  };

  const saveToHistory = () => {
    const item: SavedReceiptItem = {
      id: `${Date.now()}`,
      savedAt: new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      data: { ...data },
    };
    const updated = [item, ...history].slice(0, 20);
    setHistory(updated);
    try {
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    showToast('Kuitansi disimpan ke riwayat browser!');
  };

  const deleteHistoryItem = (id: string) => {
    const updated = history.filter((item) => item.id !== id);
    setHistory(updated);
    try {
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setBusyAction('pdf');
      await downloadAsPdf(data);
      showToast(`Berhasil mengunduh ${getEffectiveFilename(data)}.pdf`);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat PDF');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadDocx = async () => {
    try {
      setBusyAction('docx');
      await downloadAsDocx(data);
      showToast(`Berhasil mengunduh ${getEffectiveFilename(data)}.docx`);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal membuat file Word');
    } finally {
      setBusyAction(null);
    }
  };

  const handleResetDefault = () => {
    setData({ ...DEFAULT_RECEIPT_DATA, autoFilename: true });
    setPakaiIsoDate('2026-12-12');
    setPakaiTime('06:00');
    setTanggalIsoDate('2026-12-12');
    showToast('Dikembalikan ke contoh awal');
  };

  const handleClearFields = () => {
    setData({
      receiptNo: '',
      namaPemesan: '',
      perusahaan: 'CPBGB',
      currency: 'IDR',
      amountNumber: '',
      ketPrefix: 'Pemakaian bus order no.',
      orderNo: '',
      bgLabel: 'No. BG',
      bgNo: '',
      jenisBus: '54 Seats High Deck',
      tglJamPakai: '',
      tanggal: '',
      customFilename: '',
      autoFilename: true,
    });
    showToast('Form dikosongkan untuk input baru');
  };

  const effectiveName = getEffectiveFilename(data);

  const handleUnlock = () => {
    setIsUnlocked(true);
    try {
      sessionStorage.setItem(SESSION_KEY_UNLOCKED, 'true');
    } catch {
      // ignore
    }
  };

  const handleLock = () => {
    setIsUnlocked(false);
    try {
      sessionStorage.removeItem(SESSION_KEY_UNLOCKED);
    } catch {
      // ignore
    }
  };

  const switchMobileView = (view: 'form' | 'preview') => {
    setMobileView(view);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!isUnlocked) {
    return <PinGate onUnlock={handleUnlock} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setSidebarOpen(false)}
          />

          {/* Sidebar Panel */}
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col justify-between bg-white shadow-2xl">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-emerald-800 to-teal-600 px-4 py-4 text-white">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 items-center justify-center rounded-xl bg-white px-2.5 py-1 shadow-xs">
                    <img
                      src="/logo-bigbird.png"
                      alt="Bigbird"
                      className="h-6 w-auto object-contain"
                    />
                  </div>
                  <div>
                    <div className="text-xs font-bold leading-tight">
                      Menu Kuitansi
                    </div>
                    <div className="text-[10px] text-emerald-100">
                      Pilih halaman
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Tutup menu"
                  className="cursor-pointer rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="space-y-1.5 p-3">
                <div className="px-2 py-1 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  Halaman
                </div>
                <button
                  type="button"
                  onClick={() => switchMobileView('form')}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-semibold transition ${
                    mobileView === 'form'
                      ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <PenSquare className="h-4 w-4 shrink-0" />
                  <div>
                    <div>Data Kuitansi</div>
                    <div className="text-[11px] font-normal text-slate-500">
                      Isi & ubah nominal kuitansi
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => switchMobileView('preview')}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-semibold transition ${
                    mobileView === 'preview'
                      ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Eye className="h-4 w-4 shrink-0" />
                  <div>
                    <div>Live Preview</div>
                    <div className="text-[11px] font-normal text-slate-500">
                      Lihat hasil kuitansi ukuran A4
                    </div>
                  </div>
                </button>

                <div className="my-3 border-t border-slate-100 pt-3">
                  <div className="px-2 py-1 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    Unduh & Keamanan
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    handleDownloadPdf();
                  }}
                  disabled={busyAction !== null}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-xl bg-emerald-700 px-3.5 py-2.5 text-left text-sm font-bold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-60"
                >
                  <FileDown className="h-4 w-4 shrink-0" />
                  <span>Unduh PDF (.pdf)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    handleDownloadDocx();
                  }}
                  disabled={busyAction !== null}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-xl bg-blue-700 px-3.5 py-2.5 text-left text-sm font-bold text-white shadow-xs transition hover:bg-blue-800 disabled:opacity-60"
                >
                  <FileText className="h-4 w-4 shrink-0" />
                  <span>Unduh Word (.docx)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    handleLock();
                  }}
                  className="mt-2 flex w-full cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <Lock className="h-4 w-4 shrink-0" />
                  <span>Kunci Halaman (PIN)</span>
                </button>
              </nav>
            </div>

            <div className="border-t border-slate-100 p-4 text-center text-[11px] text-slate-400">
              &copy; {new Date().getFullYear()}{' '}
              <span className="font-semibold text-slate-600">AcaMedia</span>
            </div>
          </aside>
        </div>
      )}

      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-emerald-800/20 bg-gradient-to-r from-emerald-800 to-teal-600 text-white shadow-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Mobile Sidebar Trigger Button */}
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu sidebar"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/25 transition hover:bg-white/25 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex h-9 items-center justify-center rounded-xl bg-white px-2.5 py-1 shadow-sm sm:h-10 sm:px-3">
              <img
                src="/logo-bigbird.png"
                alt="Bigbird Logo"
                className="h-5 w-auto object-contain sm:h-6"
              />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-base font-bold tracking-tight sm:text-lg">
                Editor Kuitansi
              </h1>
              <p className="hidden text-xs text-emerald-100 md:block">
                Edit nominal & detail pemesanan • Unduh PDF atau Word (.docx)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={busyAction !== null}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold text-emerald-800 shadow-sm transition hover:bg-emerald-50 disabled:opacity-60 sm:px-4 sm:text-sm"
            >
              <FileDown className="h-4 w-4" />
              <span>{busyAction === 'pdf' ? 'Proses...' : 'PDF'}</span>
              <span className="hidden sm:inline">(.pdf)</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadDocx}
              disabled={busyAction !== null}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-950/60 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/30 transition hover:bg-emerald-950/80 disabled:opacity-60 sm:px-4 sm:text-sm"
            >
              <FileText className="h-4 w-4" />
              <span>{busyAction === 'docx' ? 'Proses...' : 'Word'}</span>
              <span className="hidden sm:inline">(.docx)</span>
            </button>
            <button
              type="button"
              onClick={handleLock}
              title="Kunci kembali halaman"
              className="hidden cursor-pointer items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-white ring-1 ring-white/25 transition hover:bg-white/20 sm:inline-flex"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Kunci</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Main Content Grid */}
      <main className="mx-auto mt-6 grid w-full max-w-7xl flex-1 grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Form Editor */}
        <section
          className={`space-y-5 lg:col-span-5 ${
            mobileView === 'form' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-800">
                  Data Kuitansi
                </h2>
                <p className="text-xs text-slate-500">
                  <span className="lg:hidden">
                    Buka menu Live Preview untuk melihat tampilan kuitansi
                  </span>
                  <span className="hidden lg:inline">
                    Perubahan otomatis tampil di preview sebelah kanan
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleClearFields}
                  title="Kosongkan untuk data baru"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  Baru
                </button>
                <button
                  type="button"
                  onClick={handleResetDefault}
                  title="Kembalikan ke data contoh awal"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Contoh
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {/* Row 1: Receipt No & Perusahaan */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Receipt Number / No. Kuitansi
                  </label>
                  <input
                    type="text"
                    value={data.receiptNo}
                    onChange={(e) => updateField('receiptNo', e.target.value)}
                    placeholder="Contoh: 339061"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                  />
                  <span className="mt-0.5 block text-[11px] text-slate-400">
                    Otomatis tampil di atas & di kotak Receipt
                  </span>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Perusahaan
                  </label>
                  <input
                    type="text"
                    value={data.perusahaan}
                    onChange={(e) => updateField('perusahaan', e.target.value)}
                    placeholder="Contoh: CPBGB"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                  />
                </div>
              </div>

              {/* Row 2: Nama Pemesan */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Pemesan
                </label>
                <input
                  type="text"
                  value={data.namaPemesan}
                  onChange={(e) => updateField('namaPemesan', e.target.value)}
                  placeholder="Contoh: BP DWI"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                />
              </div>

              {/* Row 3: Total Amount */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                <label className="mb-1 block text-xs font-bold text-emerald-900">
                  Total Amount (Nominal Pembayaran)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={data.currency}
                    onChange={(e) => updateField('currency', e.target.value)}
                    className="w-16 shrink-0 rounded-lg border border-emerald-300 bg-white px-2 py-2 text-center text-sm font-bold text-slate-800 focus:border-emerald-600 focus:outline-none sm:w-20 sm:px-3"
                    placeholder="IDR"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={data.amountNumber}
                    onChange={(e) => handleAmountChange(e.target.value)}
                    placeholder="Contoh: 9.724.000"
                    className="min-w-0 flex-1 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-base font-bold text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                  />
                </div>
                <span className="mt-1 block text-[11px] text-emerald-700">
                  Ketik angka saja, titik ribuan terformat otomatis & sinkron di 2 bagian kuitansi.
                </span>
              </div>

              {/* Row 4: Keterangan Pembayaran + Order No + No. BG */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="text-xs font-bold text-slate-700">
                  Keterangan Pembayaran & Nomor BG
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Teks Keterangan (Tebal)
                    </label>
                    <input
                      type="text"
                      value={data.ketPrefix}
                      onChange={(e) => updateField('ketPrefix', e.target.value)}
                      placeholder="Pemakaian bus order no."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Nomor Order
                    </label>
                    <input
                      type="text"
                      value={data.orderNo}
                      onChange={(e) => updateField('orderNo', e.target.value)}
                      placeholder="BC702780"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Label Kanan
                    </label>
                    <input
                      type="text"
                      value={data.bgLabel}
                      onChange={(e) => updateField('bgLabel', e.target.value)}
                      placeholder="No. BG"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Nomor BG (Kosongkan jika tidak ada)
                    </label>
                    <input
                      type="text"
                      value={data.bgNo}
                      onChange={(e) => updateField('bgNo', e.target.value)}
                      placeholder="695370"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Row 5: Jenis Bus */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Jenis Bus
                </label>
                <input
                  type="text"
                  list="bus-presets-list"
                  value={data.jenisBus}
                  onChange={(e) => updateField('jenisBus', e.target.value)}
                  placeholder="Contoh: 54 Seats High Deck"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                />
                <datalist id="bus-presets-list">
                  {BUS_PRESETS.map((preset) => (
                    <option key={preset} value={preset} />
                  ))}
                </datalist>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {BUS_PRESETS.slice(0, 4).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateField('jenisBus', preset)}
                      className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] transition ${
                        data.jenisBus === preset
                          ? 'border-emerald-600 bg-emerald-50 font-semibold text-emerald-800'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Row 6: Tgl/Jam Pakai */}
              <div>
                <label className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Tgl/Jam Pakai</span>
                  <span className="font-normal text-slate-400">
                    Pilih dari kalender atau ketik langsung
                  </span>
                </label>
                <div className="mb-2 grid grid-cols-5 gap-2">
                  <div className="relative col-span-3">
                    <input
                      type="date"
                      value={pakaiIsoDate}
                      onChange={(e) =>
                        handlePakaiPickerChange(e.target.value, pakaiTime)
                      }
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="time"
                      value={pakaiTime}
                      onChange={(e) =>
                        handlePakaiPickerChange(pakaiIsoDate, e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
                <input
                  type="text"
                  value={data.tglJamPakai}
                  onChange={(e) => updateField('tglJamPakai', e.target.value)}
                  placeholder="Contoh: 12/12/2026 Sabtu, 06:00"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                />
              </div>

              {/* Row 7: Tanggal Kuitansi */}
              <div>
                <label className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Tanggal Kuitansi</span>
                  <span className="inline-flex items-center gap-1 font-normal text-slate-400">
                    <Calendar className="h-3 w-3" /> Kalender cepat
                  </span>
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="date"
                    value={tanggalIsoDate}
                    onChange={(e) => handleTanggalPickerChange(e.target.value)}
                    className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={data.tanggal}
                    onChange={(e) => updateField('tanggal', e.target.value)}
                    placeholder="Contoh: 12/12/2026"
                    className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                  />
                </div>
              </div>

              {/* Row 8: Nama File Unduhan */}
              <div className="border-t border-slate-100 pt-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Nama File Saat Diunduh
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={data.autoFilename}
                      onChange={(e) =>
                        updateField('autoFilename', e.target.checked)
                      }
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                    />
                    Otomatis dari Order & Nama
                  </label>
                </div>

                {data.autoFilename ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
                    {effectiveName}.pdf / .docx
                  </div>
                ) : (
                  <input
                    type="text"
                    value={data.customFilename}
                    onChange={(e) =>
                      updateField('customFilename', e.target.value)
                    }
                    placeholder="KWTBC7027801 - BP DWI"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                )}
              </div>

              {/* Mobile Preview Shortcut */}
              <button
                type="button"
                onClick={() => switchMobileView('preview')}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100 lg:hidden"
              >
                <Eye className="h-4 w-4" />
                Lihat Live Preview Kuitansi
              </button>

              {/* Action Buttons Bottom */}
              <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={busyAction !== null}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
                >
                  <FileDown className="h-4 w-4" />
                  Download PDF (.pdf)
                </button>
                <button
                  type="button"
                  onClick={handleDownloadDocx}
                  disabled={busyAction !== null}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-60"
                >
                  <FileText className="h-4 w-4" />
                  Download Word (.docx)
                </button>
              </div>

              <button
                type="button"
                onClick={saveToHistory}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Save className="h-3.5 w-3.5 text-emerald-700" />
                Simpan ke Riwayat Browser (Agar Bisa Dibuka Lagi)
              </button>
            </div>
          </div>

          {/* Saved History Card */}
          {history.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <History className="h-4 w-4 text-emerald-700" />
                <h3 className="text-sm font-bold text-slate-800">
                  Riwayat Tersimpan ({history.length})
                </h3>
              </div>
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs hover:border-emerald-200"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setData(item.data);
                        showToast('Data kuitansi dimuat dari riwayat');
                      }}
                      className="flex-1 cursor-pointer text-left"
                    >
                      <div className="font-bold text-slate-800">
                        #{item.data.receiptNo || '-'} •{' '}
                        {item.data.namaPemesan || 'Tanpa Nama'}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.data.currency} {item.data.amountNumber} •{' '}
                        {item.savedAt}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHistoryItem(item.id)}
                      className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Hapus dari riwayat"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Live Preview */}
        <section
          className={`lg:col-span-7 ${
            mobileView === 'preview' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-slate-200/70 p-4 shadow-inner sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-800">
                  Live Preview Kuitansi (Ukuran Asli A4)
                </h2>
                <p className="text-xs text-slate-500">
                  Hasil unduhan PDF & Word akan persis mengikuti tampilan ini
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFullA4((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50"
              >
                {showFullA4 ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" />
                    Fokus Area Kuitansi
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5" />
                    Tampilkan Kertas A4 Penuh
                  </>
                )}
              </button>
            </div>

            <ReceiptPreview data={data} showFullA4={showFullA4} />

            {/* Mobile Quick Actions under Preview */}
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3 lg:hidden">
              <button
                type="button"
                onClick={() => switchMobileView('form')}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50"
              >
                <PenSquare className="h-4 w-4" />
                Edit Data Kuitansi
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={busyAction !== null}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-60"
              >
                <FileDown className="h-4 w-4" />
                Download PDF
              </button>
              <button
                type="button"
                onClick={handleDownloadDocx}
                disabled={busyAction !== null}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-800 disabled:opacity-60"
              >
                <FileText className="h-4 w-4" />
                Download Word
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Website Footer Credit */}
      <footer className="mt-12 border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4">
          &copy; {new Date().getFullYear()}{' '}
          <span className="font-semibold text-slate-800">AcaMedia</span>. All
          rights reserved.
        </div>
      </footer>
    </div>
  );
}

export default App;
