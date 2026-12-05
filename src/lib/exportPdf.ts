import { jsPDF } from 'jspdf';
import { ReceiptData, getEffectiveFilename, getFormattedTotalAmount } from '../types';

let cachedHeaderDataUrl: string | null = null;
let cachedFooterDataUrl: string | null = null;

async function loadImageAsDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Gagal memuat gambar ${url}`);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function generatePdfInstance(data: ReceiptData): Promise<jsPDF> {
  if (!cachedHeaderDataUrl) {
    cachedHeaderDataUrl = await loadImageAsDataUrl('/header-bigbird.jpg');
  }
  if (!cachedFooterDataUrl) {
    cachedFooterDataUrl = await loadImageAsDataUrl('/footer-bigbird.jpg');
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const y0 = 12.6; // Top offset of receipt group on A4 page (453643 EMU)
  const totalAmount = getFormattedTotalAmount(data);

  // 1. Header Banner Image (Bigbird | Kuitansi)
  doc.addImage(cachedHeaderDataUrl, 'JPEG', 0.25, y0, 209.5, 29.59);

  // 2. Top Header Outer Border (wraps banner + top summary strip)
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.34);
  doc.rect(0.17, y0, 209.66, 48.19, 'S');

  // 3. Top Summary Strip (Total Amount on left, Receipt No on right)
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Total Amount', 2.03, 46.1);
  doc.text('Receipt No', 160.67, 46.1);

  doc.setFont('times', 'bold');
  doc.setFontSize(11.5);
  doc.text(totalAmount, 4.06, 54.8);
  doc.text(data.receiptNo, 160.68, 54.8);

  // 4. Middle Gray Frame (#BDBDBD with black border)
  doc.setFillColor(189, 189, 189);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.34);
  doc.rect(0.17, y0 + 48.19, 209.66, 92.64, 'FD');

  // 5. Inner White Card (#FFFFFF with black border)
  doc.setFillColor(255, 255, 255);
  doc.rect(6.18, y0 + 50.21, 195.58, 88.53, 'FD');

  // 6. "Receipt" Heading inside White Card
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text('Receipt', 95.29, y0 + 62.6);

  // 7. 8 Detail Rows inside White Card
  const labelX = 14.4;
  const colonX = 65.89;
  const valueX = 69.42;

  const rows: Array<{
    label: string;
    y: number;
    value?: string;
    isKeterangan?: boolean;
  }> = [
    { label: 'Receipt Number', y: y0 + 74.42, value: data.receiptNo },
    { label: 'Nama Pemesan', y: y0 + 82.63, value: data.namaPemesan },
    { label: 'Perusahaan', y: y0 + 90.85, value: data.perusahaan },
    { label: 'Total Amount', y: y0 + 99.24, value: totalAmount },
    { label: 'Keterangan Pembayaran', y: y0 + 107.36, isKeterangan: true },
    { label: 'Jenis Bus', y: y0 + 115.58, value: data.jenisBus },
    { label: 'Tgl/Jam Pakai', y: y0 + 123.88, value: data.tglJamPakai },
    { label: 'Tanggal', y: y0 + 132.09, value: data.tanggal },
  ];

  doc.setFontSize(10.5);
  for (const row of rows) {
    // Bold label + bold colon
    doc.setFont('helvetica', 'bold');
    doc.text(row.label, labelX, row.y);
    doc.text(':', colonX, row.y);

    if (row.isKeterangan) {
      const prefix = data.ketPrefix.trim();
      const orderNo = data.orderNo.trim();
      let curX = valueX;

      if (prefix) {
        doc.setFont('helvetica', 'bold');
        doc.text(prefix, curX, row.y);
        curX += doc.getTextWidth(prefix) + 3.2;
      }
      if (orderNo) {
        doc.setFont('helvetica', 'normal');
        doc.text(orderNo, curX, row.y);
      }

      const bgLabel = data.bgLabel.trim();
      const bgNo = data.bgNo.trim();
      if (bgNo) {
        if (bgLabel) {
          doc.setFont('helvetica', 'bold');
          doc.text(bgLabel, 146.28, row.y + 0.25);
        }
        doc.setFont('helvetica', 'normal');
        doc.text(bgNo, 162.7, row.y + 0.25);
      }
    } else if (row.value) {
      doc.setFont('helvetica', 'normal');
      doc.text(row.value, valueX, row.y);
    }
  }

  // 8. Bottom Footer Banner Image (PT. Big Bird Pusaka address)
  doc.addImage(cachedFooterDataUrl, 'JPEG', 0, y0 + 140.83, 210.0, 28.83);

  return doc;
}

export async function downloadAsPdf(data: ReceiptData): Promise<void> {
  const doc = await generatePdfInstance(data);
  const filename = `${getEffectiveFilename(data)}.pdf`;
  doc.save(filename);
}

