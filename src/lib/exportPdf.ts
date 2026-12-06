import { jsPDF } from 'jspdf';
import {
  ReceiptData,
  ReceiptTemplate,
  TemplateRowConfig,
  createDefaultReceiptTemplate,
  getEffectiveFilename,
  getFormattedTotalAmount,
} from '../types';
import { computeReceiptLayout } from './receiptLayout';
import { renderTextFooterToJpeg, renderTextHeaderToJpeg } from './bannerCanvas';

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

function hexToRgb(hex: string): [number, number, number] {
  const clean = (hex || '#000000').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0, 0, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function getImageFormat(dataUrl: string): 'JPEG' | 'PNG' {
  return dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
}

function getRowValue(row: TemplateRowConfig, data: ReceiptData, totalAmount: string): string {
  switch (row.key) {
    case 'receiptNo':
      return data.receiptNo;
    case 'namaPemesan':
      return data.namaPemesan;
    case 'perusahaan':
      return data.perusahaan;
    case 'totalAmount':
      return totalAmount;
    case 'jenisBus':
      return data.jenisBus;
    case 'tglJamPakai':
      return data.tglJamPakai;
    case 'tanggal':
      return data.tanggal;
    case 'custom': {
      const override = data.customRowValues?.[row.id];
      return override !== undefined ? override : row.defaultValue || '';
    }
    case 'keterangan':
    default:
      return '';
  }
}

export async function generatePdfInstance(
  data: ReceiptData,
  template: ReceiptTemplate = createDefaultReceiptTemplate()
): Promise<jsPDF> {
  const layout = computeReceiptLayout(template);

  // Resolve Header Image DataURL if needed
  let headerDataUrl: string | null = null;
  if (template.headerMode === 'default') {
    if (!cachedHeaderDataUrl) {
      cachedHeaderDataUrl = await loadImageAsDataUrl('/header-bigbird.jpg');
    }
    headerDataUrl = cachedHeaderDataUrl;
  } else if (template.headerMode === 'custom-image') {
    if (template.headerImageDataUrl) {
      headerDataUrl = template.headerImageDataUrl;
    } else {
      if (!cachedHeaderDataUrl) {
        cachedHeaderDataUrl = await loadImageAsDataUrl('/header-bigbird.jpg');
      }
      headerDataUrl = cachedHeaderDataUrl;
    }
  } else if (template.headerMode === 'text') {
    headerDataUrl = renderTextHeaderToJpeg(template.textHeader);
  }

  // Resolve Footer Image DataURL if needed
  let footerDataUrl: string | null = null;
  if (template.footerMode === 'default') {
    if (!cachedFooterDataUrl) {
      cachedFooterDataUrl = await loadImageAsDataUrl('/footer-bigbird.jpg');
    }
    footerDataUrl = cachedFooterDataUrl;
  } else if (template.footerMode === 'custom-image') {
    if (template.footerImageDataUrl) {
      footerDataUrl = template.footerImageDataUrl;
    } else {
      if (!cachedFooterDataUrl) {
        cachedFooterDataUrl = await loadImageAsDataUrl('/footer-bigbird.jpg');
      }
      footerDataUrl = cachedFooterDataUrl;
    }
  } else if (template.footerMode === 'text') {
    footerDataUrl = renderTextFooterToJpeg(template.textFooter);
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const totalAmount = getFormattedTotalAmount(data);
  const borderColor = hexToRgb(template.borderColor);
  const frameBg = hexToRgb(template.frameBgColor);
  const cardBg = hexToRgb(template.cardBgColor);
  const textColor = hexToRgb(template.textColor);
  const titleColor = hexToRgb(template.titleColor);
  const borderWidthMm = Math.max(0.18, (template.borderWidthPt || 1) * 0.34);
  const font = template.fontFamily || 'helvetica';

  // 1. Top Header Box (Banner + Summary Strip)
  if (layout.topBoxHeight > 0) {
    doc.setFillColor(...cardBg);
    doc.setDrawColor(...borderColor);
    doc.setLineWidth(borderWidthMm);
    doc.rect(0.17, layout.y0, 209.66, layout.topBoxHeight, 'FD');

    if (layout.hasHeader && headerDataUrl) {
      doc.addImage(
        headerDataUrl,
        getImageFormat(headerDataUrl),
        0.25,
        layout.y0,
        209.5,
        layout.headerHeight
      );
      // Re-stroke border on top of banner edge for crispness
      doc.setDrawColor(...borderColor);
      doc.setLineWidth(borderWidthMm);
      doc.rect(0.17, layout.y0, 209.66, layout.topBoxHeight, 'S');
    }

    if (layout.hasSummary) {
      const stripBaseY = layout.y0 + layout.headerHeight;
      doc.setTextColor(...textColor);
      doc.setFont(font, 'bold');
      doc.setFontSize(template.bodyFontSizePt);
      doc.text(template.summaryLeftLabel, 2.03, stripBaseY + 3.91);
      doc.text(template.summaryRightLabel, 160.67, stripBaseY + 3.91);

      doc.setFont('times', 'bold');
      doc.setFontSize(11.5);
      doc.text(totalAmount, 4.06, stripBaseY + 12.61);
      doc.text(data.receiptNo, 160.68, stripBaseY + 12.61);
    }
  }

  // 2. Middle Frame
  doc.setFillColor(...frameBg);
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(borderWidthMm);
  doc.rect(0.17, layout.frameTop, 209.66, layout.frameHeight, 'FD');

  // 3. Inner Card
  doc.setFillColor(...cardBg);
  doc.rect(6.18, layout.cardTop, 195.58, layout.cardHeight, 'FD');

  // 4. Card Heading ("Receipt")
  if (template.cardTitle.trim()) {
    doc.setTextColor(...titleColor);
    doc.setFont(font, 'bold');
    doc.setFontSize(template.titleFontSizePt);
    const titleBaselineY = layout.titleTop + template.titleFontSizePt * 0.298;
    if (template.cardTitleAlign === 'left') {
      doc.text(template.cardTitle, layout.labelX, titleBaselineY);
    } else {
      doc.text(template.cardTitle, 6.18 + 195.58 / 2, titleBaselineY, {
        align: 'center',
      });
    }
  }

  // 5. Detail Rows inside White Card
  doc.setTextColor(...textColor);
  doc.setFontSize(template.bodyFontSizePt);
  const rowBaselineOffset = template.bodyFontSizePt * 0.333;

  for (let i = 0; i < layout.visibleRows.length; i++) {
    const row = layout.visibleRows[i];
    const rowY = layout.rowsStartTop + i * layout.rowSpacing + rowBaselineOffset;

    doc.setFont(font, 'bold');
    doc.text(row.label, layout.labelX, rowY);
    doc.text(':', layout.colonX, rowY);

    if (row.key === 'keterangan') {
      const prefix = data.ketPrefix.trim();
      const orderNo = data.orderNo.trim();
      let curX = layout.valueX;

      if (prefix) {
        doc.setFont(font, 'bold');
        doc.text(prefix, curX, rowY);
        curX += doc.getTextWidth(prefix) + 3.2;
      }
      if (orderNo) {
        doc.setFont(font, 'normal');
        doc.text(orderNo, curX, rowY);
      }

      const bgLabel = data.bgLabel.trim();
      const bgNo = data.bgNo.trim();
      if (bgNo) {
        if (bgLabel) {
          doc.setFont(font, 'bold');
          doc.text(bgLabel, 146.28, rowY + 0.25);
        }
        doc.setFont(font, 'normal');
        doc.text(bgNo, 162.7, rowY + 0.25);
      }
    } else {
      const val = getRowValue(row, data, totalAmount);
      if (val) {
        doc.setFont(font, 'normal');
        doc.text(val, layout.valueX, rowY);
      }
    }
  }

  // 6. Optional Note & Signature Block
  if (template.signature.enabled) {
    const sigLeft = layout.labelX;
    const sigRight = 6.18 + 195.58 - (layout.labelX - 6.18);
    const sigY = layout.signatureTop;

    // Subtle divider line
    doc.setDrawColor(...borderColor);
    doc.setLineWidth(0.2);
    doc.line(sigLeft, sigY, sigRight, sigY);

    const sigBoxCenterX =
      template.signature.align === 'left' ? sigLeft + 26 : sigRight - 26;

    // Note text
    if (template.signature.noteText.trim()) {
      doc.setTextColor(...textColor);
      doc.setFont(font, 'italic');
      doc.setFontSize(8.5);
      const noteMaxW = 105;
      const lines = doc.splitTextToSize(template.signature.noteText.trim(), noteMaxW);
      if (template.signature.align === 'right') {
        doc.text(lines, sigLeft, sigY + 5.5);
      } else {
        doc.text(lines, sigRight, sigY + 5.5, { align: 'right' });
      }
    }

    // Signature column
    doc.setTextColor(...textColor);
    doc.setFont(font, 'bold');
    doc.setFontSize(9.5);
    if (template.signature.title.trim()) {
      doc.text(template.signature.title.trim(), sigBoxCenterX, sigY + 5.5, {
        align: 'center',
      });
    }
    const nameY = sigY + 23.5;
    if (template.signature.signerName.trim()) {
      doc.text(template.signature.signerName.trim(), sigBoxCenterX, nameY, {
        align: 'center',
      });
    }
    doc.setDrawColor(...textColor);
    doc.setLineWidth(0.3);
    doc.line(sigBoxCenterX - 24, nameY + 1.5, sigBoxCenterX + 24, nameY + 1.5);
  }

  // 7. Bottom Footer Banner Image
  if (layout.hasFooter && footerDataUrl) {
    doc.addImage(
      footerDataUrl,
      getImageFormat(footerDataUrl),
      0,
      layout.footerTop,
      210.0,
      layout.footerHeight
    );
  }

  return doc;
}

export async function downloadAsPdf(
  data: ReceiptData,
  template: ReceiptTemplate = createDefaultReceiptTemplate()
): Promise<void> {
  const doc = await generatePdfInstance(data, template);
  const filename = `${getEffectiveFilename(data)}.pdf`;
  doc.save(filename);
}
