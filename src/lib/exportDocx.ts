import JSZip from 'jszip';
import { ReceiptData, getEffectiveFilename, getFormattedTotalAmount } from '../types';

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function downloadAsDocx(data: ReceiptData): Promise<void> {
  const response = await fetch('/template-kuitansi.docx');
  if (!response.ok) {
    throw new Error('Gagal memuat template Word (/template-kuitansi.docx)');
  }
  const arrayBuffer = await response.arrayBuffer();
  const zip = await JSZip.loadAsync(arrayBuffer);

  const docFile = zip.file('word/document.xml');
  if (!docFile) {
    throw new Error('Struktur template-kuitansi.docx tidak valid');
  }

  let xml = await docFile.async('string');

  const totalAmount = getFormattedTotalAmount(data);
  const ketPrefix = data.ketPrefix.trim();
  const orderNo = data.orderNo.trim();
  const ketSep = ketPrefix && orderNo ? ' ' : '';
  const bgNo = data.bgNo.trim();
  const bgLabel = bgNo ? (data.bgLabel.trim() || 'No. BG') : '';

  const replacements: Record<string, string> = {
    '{{RECEIPT_NO}}': escapeXml(data.receiptNo),
    '{{NAMA_PEMESAN}}': escapeXml(data.namaPemesan),
    '{{PERUSAHAAN}}': escapeXml(data.perusahaan),
    '{{TOTAL_AMOUNT}}': escapeXml(totalAmount),
    '{{KET_PREFIX}}': escapeXml(ketPrefix),
    '{{KET_SEP}}': ketSep,
    '{{ORDER_NO}}': escapeXml(orderNo),
    '{{BG_LABEL}}': escapeXml(bgLabel),
    '{{BG_NO}}': escapeXml(bgNo),
    '{{JENIS_BUS}}': escapeXml(data.jenisBus),
    '{{TGL_PAKAI}}': escapeXml(data.tglJamPakai),
    '{{TANGGAL}}': escapeXml(data.tanggal),
  };

  for (const [placeholder, value] of Object.entries(replacements)) {
    xml = xml.split(placeholder).join(value);
  }

  zip.file('word/document.xml', xml);

  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType:
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    compression: 'DEFLATE',
  });

  const filename = `${getEffectiveFilename(data)}.docx`;
  triggerDownload(blob, filename);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

