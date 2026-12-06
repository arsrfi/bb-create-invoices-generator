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
  customRowValues?: Record<string, string>;
}

export interface SavedReceiptItem {
  id: string;
  savedAt: string;
  data: ReceiptData;
}

export interface BusTypeItem {
  id: string;
  name: string;
}

export const DEFAULT_BUS_TYPES: BusTypeItem[] = [
  { id: 'bus-1', name: '54 Seats High Deck' },
  { id: 'bus-2', name: '44 Seats Bigbird' },
  { id: 'bus-3', name: '35 Seats Medium' },
  { id: 'bus-4', name: '25 Seats Executive' },
  { id: 'bus-5', name: '14 Seats Hiace Commuter' },
  { id: 'bus-6', name: '12 Seats Goldenbird' },
];

export type BuiltinRowKey =
  | 'receiptNo'
  | 'namaPemesan'
  | 'perusahaan'
  | 'totalAmount'
  | 'keterangan'
  | 'jenisBus'
  | 'tglJamPakai'
  | 'tanggal';

export interface TemplateRowConfig {
  id: string;
  key: BuiltinRowKey | 'custom';
  label: string;
  visible: boolean;
  defaultValue?: string; // used when key === 'custom'
}

export type BannerMode = 'default' | 'custom-image' | 'text' | 'hidden';
export type TemplateFontFamily = 'helvetica' | 'times' | 'courier';

export interface TextHeaderConfig {
  companyName: string;
  subtitle: string;
  badgeTitle: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
}

export interface TextFooterConfig {
  companyName: string;
  addressLine1: string;
  addressLine2: string;
  contactInfo: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
}

export interface SignatureConfig {
  enabled: boolean;
  noteText: string;
  title: string;
  signerName: string;
  align: 'left' | 'right';
}

export interface ReceiptTemplate {
  id: string;
  name: string;
  updatedAt: string;

  // Header & Footer
  headerMode: BannerMode;
  headerImageDataUrl: string;
  textHeader: TextHeaderConfig;

  footerMode: BannerMode;
  footerImageDataUrl: string;
  textFooter: TextFooterConfig;

  // Top Summary Strip
  showSummaryStrip: boolean;
  summaryLeftLabel: string;
  summaryRightLabel: string;

  // Main Card & Title
  cardTitle: string;
  cardTitleAlign: 'center' | 'left';
  rows: TemplateRowConfig[];

  // Colors & Typography
  frameBgColor: string;
  cardBgColor: string;
  borderColor: string;
  borderWidthPt: number;
  titleColor: string;
  textColor: string;
  fontFamily: TemplateFontFamily;
  titleFontSizePt: number;
  bodyFontSizePt: number;
  rowSpacingMm: number;
  labelColumnWidthMm: number;

  // Optional Note & Signature
  signature: SignatureConfig;
}

export const DEFAULT_TEMPLATE_ROWS: TemplateRowConfig[] = [
  { id: 'row-receiptNo', key: 'receiptNo', label: 'Receipt Number', visible: true },
  { id: 'row-namaPemesan', key: 'namaPemesan', label: 'Nama Pemesan', visible: true },
  { id: 'row-perusahaan', key: 'perusahaan', label: 'Perusahaan', visible: true },
  { id: 'row-totalAmount', key: 'totalAmount', label: 'Total Amount', visible: true },
  { id: 'row-keterangan', key: 'keterangan', label: 'Keterangan Pembayaran', visible: true },
  { id: 'row-jenisBus', key: 'jenisBus', label: 'Jenis Bus', visible: true },
  { id: 'row-tglJamPakai', key: 'tglJamPakai', label: 'Tgl/Jam Pakai', visible: true },
  { id: 'row-tanggal', key: 'tanggal', label: 'Tanggal', visible: true },
];

export function createDefaultReceiptTemplate(
  id = 'default-bigbird',
  name = 'Default Bigbird'
): ReceiptTemplate {
  return {
    id,
    name,
    updatedAt: new Date().toISOString(),
    headerMode: 'default',
    headerImageDataUrl: '',
    textHeader: {
      companyName: 'PT. BIG BIRD PUSAKA',
      subtitle: 'Charter Bus & Transport Services',
      badgeTitle: 'KUITANSI',
      bgColor: '#065F46',
      textColor: '#FFFFFF',
      accentColor: '#10B981',
    },
    footerMode: 'default',
    footerImageDataUrl: '',
    textFooter: {
      companyName: 'PT. BIG BIRD PUSAKA',
      addressLine1: 'Jl. Mampang Prapatan Raya No. 60, Jakarta Selatan 12790',
      addressLine2: 'Indonesia',
      contactInfo: 'Telp. (021) 798 0808 • www.bluebirdgroup.com',
      bgColor: '#F8FAFC',
      textColor: '#1E293B',
      accentColor: '#065F46',
    },
    showSummaryStrip: true,
    summaryLeftLabel: 'Total Amount',
    summaryRightLabel: 'Receipt No',
    cardTitle: 'Receipt',
    cardTitleAlign: 'center',
    rows: DEFAULT_TEMPLATE_ROWS.map((r) => ({ ...r })),
    frameBgColor: '#BDBDBD',
    cardBgColor: '#FFFFFF',
    borderColor: '#000000',
    borderWidthPt: 1,
    titleColor: '#000000',
    textColor: '#000000',
    fontFamily: 'helvetica',
    titleFontSizePt: 13.5,
    bodyFontSizePt: 10.5,
    rowSpacingMm: 8.24,
    labelColumnWidthMm: 51.5,
    signature: {
      enabled: false,
      noteText: 'Terima kasih atas kepercayaan Anda menggunakan layanan kami.',
      title: 'Hormat Kami,',
      signerName: 'Bagian Keuangan',
      align: 'right',
    },
  };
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
  customRowValues: {},
};

export const DEFAULT_RECEIPT_DATA: ReceiptData = {
  receiptNo: '339061',
  namaPemesan: 'Bpk. Budi Santoso',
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
  customFilename: 'KWTBC702780 - Budi Santoso',
  autoFilename: false,
  customRowValues: {},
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

export function getCssFontFamily(font: TemplateFontFamily): string {
  switch (font) {
    case 'times':
      return '"Times New Roman", Times, serif';
    case 'courier':
      return '"Courier New", Courier, monospace';
    case 'helvetica':
    default:
      return 'Arial, Helvetica, sans-serif';
  }
}

export function isStandardDocxStructure(template: ReceiptTemplate): boolean {
  if (template.headerMode === 'hidden' || template.footerMode === 'hidden') {
    return false;
  }
  if (!template.showSummaryStrip) return false;
  if (template.signature.enabled) return false;
  if (template.cardTitleAlign !== 'center') return false;
  if (template.fontFamily !== 'helvetica') return false;
  if (
    Math.abs(template.titleFontSizePt - 13.5) > 0.1 ||
    Math.abs(template.bodyFontSizePt - 10.5) > 0.1 ||
    Math.abs(template.rowSpacingMm - 8.24) > 0.1 ||
    Math.abs(template.labelColumnWidthMm - 51.5) > 0.5
  ) {
    return false;
  }
  const defaultKeys: BuiltinRowKey[] = [
    'receiptNo',
    'namaPemesan',
    'perusahaan',
    'totalAmount',
    'keterangan',
    'jenisBus',
    'tglJamPakai',
    'tanggal',
  ];
  if (template.rows.length !== defaultKeys.length) return false;
  for (let i = 0; i < defaultKeys.length; i++) {
    if (!template.rows[i].visible || template.rows[i].key !== defaultKeys[i]) {
      return false;
    }
  }
  return true;
}
