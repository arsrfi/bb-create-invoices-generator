export interface ReceiptData {
  receiptNo: string;
  namaPemesan: string;
  perusahaan: string;
  currency: string;
  amountNumber: string; // digits or formatted e.g. "9.724.000"
  ketPrefix: string;    // e.g. "Pemakaian bus order no."
  orderNo: string;      // e.g. "BC702780"
  bgLabel: string;      // e.g. "No. BG"
  bgNo: string;         // e.g. "695370"
  jenisBus: string;     // e.g. "54 Seats High Deck"
  tglJamPakai: string;  // e.g. "12/12/2026 Sabtu, 06:00"
  tanggal: string;      // e.g. "12/12/2026"
  customFilename: string;
  autoFilename: boolean;
}

export interface SavedReceiptItem {
  id: string;
  savedAt: string;
  data: ReceiptData;
}

export const EMPTY_RECEIPT_DATA: ReceiptData = {
  receiptNo: '',
  namaPemesan: '',
  perusahaan: '',
  currency: 'IDR',
  amountNumber: '',
  ketPrefix: '',
  orderNo: '',
  bgLabel: 'No. BG',
  bgNo: '',
  jenisBus: '',
  tglJamPakai: '',
  tanggal: '',
  customFilename: '',
  autoFilename: true,
};

export const DEFAULT_RECEIPT_DATA: ReceiptData = {
  receiptNo: '339061',
  namaPemesan: 'BP DWI',
  perusahaan: 'CPBGB',
  currency: 'IDR',
  amountNumber: '9.724.000',
  ketPrefix: 'Pemakaian bus order no.',
  orderNo: 'BC702780',
  bgLabel: 'No. BG',
  bgNo: '695370',
  jenisBus: '54 Seats High Deck',
  tglJamPakai: '12/12/2026 Sabtu, 06:00',
  tanggal: '12/12/2026',
  customFilename: 'KWTBC7027801 - BP DWI',
  autoFilename: false,
};

export const HARI_INDONESIA = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function formatThousandDots(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function getFormattedTotalAmount(data: ReceiptData): string {
  const cur = data.currency.trim();
  const amt = data.amountNumber.trim();
  if (!amt) return '';
  if (!cur) return amt;
  return `${cur} ${amt}`;
}

export function getEffectiveFilename(data: ReceiptData): string {
  if (!data.autoFilename && data.customFilename.trim()) {
    return data.customFilename.trim().replace(/[\\/:*?"<>|]/g, '-');
  }
  const ord = data.orderNo.trim() || data.receiptNo.trim() || 'KUITANSI';
  const pemesan = data.namaPemesan.trim();
  const base = pemesan ? `KWT${ord} - ${pemesan}` : `KWT${ord}`;
  return base.replace(/[\\/:*?"<>|]/g, '-');
}

export function formatDateToDDMMYYYY(isoDate: string): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return '';
  return `${d}/${m}/${y}`;
}

export function formatDateAndTimeToPakai(isoDate: string, timeHHMM: string): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return '';
  const dateObj = new Date(y, m - 1, d);
  const hari = HARI_INDONESIA[dateObj.getDay()];
  const dd = String(d).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  const jam = timeHHMM || '06:00';
  return `${dd}/${mm}/${y} ${hari}, ${jam}`;
}

