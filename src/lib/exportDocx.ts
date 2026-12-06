import JSZip from 'jszip';
import {
  DEFAULT_TEMPLATE_ROWS,
  ReceiptData,
  ReceiptTemplate,
  TemplateRowConfig,
  createDefaultReceiptTemplate,
  getEffectiveFilename,
  getFormattedTotalAmount,
  isStandardDocxStructure,
} from '../types';
import { renderTextFooterToJpeg, renderTextHeaderToJpeg } from './bannerCanvas';

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function stripHex(hex: string, fallback = '000000'): string {
  const clean = (hex || fallback).replace('#', '').trim().toUpperCase();
  if (clean.length === 3) {
    return clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  return /^[0-9A-F]{6}$/.test(clean) ? clean : fallback;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function fetchAsUint8Array(url: string): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Gagal memuat asset ${url}`);
  return new Uint8Array(await res.arrayBuffer());
}

async function resolveBannerBytes(
  mode: ReceiptTemplate['headerMode'],
  customDataUrl: string,
  defaultUrl: string,
  textRenderer: () => string
): Promise<Uint8Array | null> {
  if (mode === 'hidden') return null;
  if (mode === 'text') {
    const dataUrl = textRenderer();
    return dataUrl ? dataUrlToUint8Array(dataUrl) : null;
  }
  if (mode === 'custom-image' && customDataUrl) {
    return dataUrlToUint8Array(customDataUrl);
  }
  return fetchAsUint8Array(defaultUrl);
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

/**
 * Patches the official /template-kuitansi.docx for standard 8-row structure
 * while applying custom banner images, colors, and renamed labels.
 */
async function buildPatchedStandardDocx(
  data: ReceiptData,
  template: ReceiptTemplate
): Promise<Blob> {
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

  // Swap header/footer images if customized or text-rendered
  if (template.headerMode !== 'default') {
    const bytes = await resolveBannerBytes(
      template.headerMode,
      template.headerImageDataUrl,
      '/header-bigbird.jpg',
      () => renderTextHeaderToJpeg(template.textHeader)
    );
    if (bytes) {
      zip.file('word/media/image1.jpeg', bytes);
    }
  }
  if (template.footerMode !== 'default') {
    const bytes = await resolveBannerBytes(
      template.footerMode,
      template.footerImageDataUrl,
      '/footer-bigbird.jpg',
      () => renderTextFooterToJpeg(template.textFooter)
    );
    if (bytes) {
      zip.file('word/media/image2.jpeg', bytes);
    }
  }

  // Patch frame background color (default BDBDBD)
  const frameHex = stripHex(template.frameBgColor, 'BDBDBD');
  if (frameHex !== 'BDBDBD') {
    xml = xml.replace(/srgbClr val="BDBDBD"/gi, `srgbClr val="${frameHex}"`);
    xml = xml.replace(/#bdbdbd/gi, `#${frameHex.toLowerCase()}`);
  }

  // Patch card background color (default FFFFFF)
  const cardHex = stripHex(template.cardBgColor, 'FFFFFF');
  if (cardHex !== 'FFFFFF') {
    xml = xml.replace(/srgbClr val="FFFFFF"/gi, `srgbClr val="${cardHex}"`);
  }

  // Patch border color (default 000000)
  const borderHex = stripHex(template.borderColor, '000000');
  if (borderHex !== '000000') {
    xml = xml.replace(/srgbClr val="000000"/gi, `srgbClr val="${borderHex}"`);
  }

  // Patch editable single-token card title ("Receipt") if changed
  if (template.cardTitle.trim() && template.cardTitle.trim() !== 'Receipt') {
    xml = xml.replace(
      /<w:t>Receipt<\/w:t>(?=<\/w:r><\/w:p>)/g,
      `<w:t>${escapeXml(template.cardTitle.trim())}</w:t>`
    );
  }

  // Patch renamed detail row labels if changed from defaults
  const rowLabelPatches: Array<[RegExp, string, string]> = [
    [/>Receipt<\/w:t><\/w:r><w:r[^>]*><w:rPr>.*?<\/w:rPr><w:t[^>]*> <\/w:t><\/w:r><w:r[^>]*><w:rPr>.*?<\/w:rPr><w:t[^>]*>Number<\/w:t>/g, DEFAULT_TEMPLATE_ROWS[0].label, template.rows[0]?.label || ''],
    [/>Nama<\/w:t><\/w:r><w:r[^>]*><w:rPr>.*?<\/w:rPr><w:t[^>]*> <\/w:t><\/w:r><w:r[^>]*><w:rPr>.*?<\/w:rPr><w:t[^>]*>Pemesan<\/w:t>/g, DEFAULT_TEMPLATE_ROWS[1].label, template.rows[1]?.label || ''],
    [/>Perusahaan<\/w:t>/g, DEFAULT_TEMPLATE_ROWS[2].label, template.rows[2]?.label || ''],
    [/>Keterangan<\/w:t><\/w:r><w:r[^>]*><w:rPr>.*?<\/w:rPr><w:t[^>]*> <\/w:t><\/w:r><w:r[^>]*><w:rPr>.*?<\/w:rPr><w:t[^>]*>Pembayaran<\/w:t>/g, DEFAULT_TEMPLATE_ROWS[4].label, template.rows[4]?.label || ''],
    [/>Jenis<\/w:t><\/w:r><w:r[^>]*><w:rPr>.*?<\/w:rPr><w:t[^>]*> Bus<\/w:t>/g, DEFAULT_TEMPLATE_ROWS[5].label, template.rows[5]?.label || ''],
    [/>Tgl\/Jam<\/w:t><\/w:r><w:r[^>]*><w:rPr>.*?<\/w:rPr><w:t[^>]*> <\/w:t><\/w:r><w:r[^>]*><w:rPr>.*?<\/w:rPr><w:t[^>]*>Pakai<\/w:t>/g, DEFAULT_TEMPLATE_ROWS[6].label, template.rows[6]?.label || ''],
    [/>Tanggal<\/w:t>/g, DEFAULT_TEMPLATE_ROWS[7].label, template.rows[7]?.label || ''],
  ];

  for (const [pattern, defaultLbl, currentLbl] of rowLabelPatches) {
    if (currentLbl && currentLbl !== defaultLbl) {
      xml = xml.replace(pattern, `>${escapeXml(currentLbl)}</w:t>`);
    }
  }

  // Replace dynamic data placeholders
  const totalAmount = getFormattedTotalAmount(data);
  const ketPrefix = data.ketPrefix.trim();
  const orderNo = data.orderNo.trim();
  const ketSep = ketPrefix && orderNo ? ' ' : '';
  const bgNo = data.bgNo.trim();
  const bgLabel = bgNo ? data.bgLabel.trim() || 'No. BG' : '';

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

  return zip.generateAsync({
    type: 'blob',
    mimeType:
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    compression: 'DEFLATE',
  });
}

function getWordFontName(font: ReceiptTemplate['fontFamily']): string {
  switch (font) {
    case 'times':
      return 'Times New Roman';
    case 'courier':
      return 'Courier New';
    case 'helvetica':
    default:
      return 'Arial';
  }
}

function makeDrawingXml(rId: string, docPrId: number, name: string, widthEmu: number, heightEmu: number): string {
  return `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${widthEmu}" cy="${heightEmu}"/><wp:docPr id="${docPrId}" name="${name}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${docPrId}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${widthEmu}" cy="${heightEmu}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

/**
 * Generates a clean, fully-editable custom OOXML .docx when the user customized
 * rows (added/removed/reordered), fonts, summary strip, or signature block.
 */
async function buildCustomStructuredDocx(
  data: ReceiptData,
  template: ReceiptTemplate
): Promise<Blob> {
  const zip = new JSZip();

  const headerBytes = await resolveBannerBytes(
    template.headerMode,
    template.headerImageDataUrl,
    '/header-bigbird.jpg',
    () => renderTextHeaderToJpeg(template.textHeader)
  );
  const footerBytes = await resolveBannerBytes(
    template.footerMode,
    template.footerImageDataUrl,
    '/footer-bigbird.jpg',
    () => renderTextFooterToJpeg(template.textFooter)
  );

  const rels: string[] = [];
  if (headerBytes) {
    zip.file('word/media/header.jpeg', headerBytes);
    rels.push(
      '<Relationship Id="rIdHeader" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/header.jpeg"/>'
    );
  }
  if (footerBytes) {
    zip.file('word/media/footer.jpeg', footerBytes);
    rels.push(
      '<Relationship Id="rIdFooter" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/footer.jpeg"/>'
    );
  }

  const fontName = getWordFontName(template.fontFamily);
  const bodySz = Math.round(template.bodyFontSizePt * 2);
  const titleSz = Math.round(template.titleFontSizePt * 2);
  const borderHex = stripHex(template.borderColor, '000000');
  const frameHex = stripHex(template.frameBgColor, 'BDBDBD');
  const cardHex = stripHex(template.cardBgColor, 'FFFFFF');
  const textHex = stripHex(template.textColor, '000000');
  const titleHex = stripHex(template.titleColor, '000000');
  const borderSz = Math.max(4, Math.round((template.borderWidthPt || 1) * 8));

  const totalAmount = getFormattedTotalAmount(data);
  const ketPrefix = data.ketPrefix.trim();
  const orderNo = data.orderNo.trim();
  const bgNo = data.bgNo.trim();
  const bgLabel = bgNo ? data.bgLabel.trim() || 'No. BG' : '';

  const pageWidthTwips = 11906; // 210mm
  const labelWidthTwips = Math.round(template.labelColumnWidthMm * 56.7);
  const colonWidthTwips = 240;
  const valueWidthTwips = Math.max(4000, 10400 - labelWidthTwips - colonWidthTwips);

  const runPr = (bold: boolean, sz = bodySz, color = textHex, font = fontName, italic = false) =>
    `<w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}"/>${
      bold ? '<w:b/><w:bCs/>' : ''
    }${italic ? '<w:i/>' : ''}<w:color w:val="${color}"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr>`;

  const borderXml = `<w:top w:val="single" w:sz="${borderSz}" w:space="0" w:color="${borderHex}"/><w:left w:val="single" w:sz="${borderSz}" w:space="0" w:color="${borderHex}"/><w:bottom w:val="single" w:sz="${borderSz}" w:space="0" w:color="${borderHex}"/><w:right w:val="single" w:sz="${borderSz}" w:space="0" w:color="${borderHex}"/>`;

  const rowSpaceAfter = Math.max(60, Math.round((template.rowSpacingMm - 4.2) * 56.7));

  // Build detail rows XML
  const visibleRows = template.rows.filter((r) => r.visible);
  const detailRowsXml = visibleRows
    .map((row) => {
      let valueRuns = '';
      if (row.key === 'keterangan') {
        if (ketPrefix) {
          valueRuns += `<w:r>${runPr(true)}<w:t xml:space="preserve">${escapeXml(ketPrefix)}</w:t></w:r>`;
        }
        if (ketPrefix && orderNo) {
          valueRuns += `<w:r>${runPr(false)}<w:t xml:space="preserve">  </w:t></w:r>`;
        }
        if (orderNo) {
          valueRuns += `<w:r>${runPr(false)}<w:t xml:space="preserve">${escapeXml(orderNo)}</w:t></w:r>`;
        }
        if (bgNo) {
          valueRuns += `<w:r>${runPr(false)}<w:t xml:space="preserve">      </w:t></w:r>`;
          if (bgLabel) {
            valueRuns += `<w:r>${runPr(true)}<w:t xml:space="preserve">${escapeXml(bgLabel)} </w:t></w:r>`;
          }
          valueRuns += `<w:r>${runPr(false)}<w:t xml:space="preserve">${escapeXml(bgNo)}</w:t></w:r>`;
        }
      } else {
        const val = getRowValue(row, data, totalAmount);
        valueRuns = `<w:r>${runPr(false)}<w:t xml:space="preserve">${escapeXml(val)}</w:t></w:r>`;
      }

      return `<w:tr>
        <w:tc><w:tcPr><w:tcW w:w="${labelWidthTwips}" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:spacing w:before="0" w:after="${rowSpaceAfter}"/></w:pPr><w:r>${runPr(true)}<w:t>${escapeXml(row.label)}</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="${colonWidthTwips}" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:spacing w:before="0" w:after="${rowSpaceAfter}"/></w:pPr><w:r>${runPr(true)}<w:t>:</w:t></w:r></w:p></w:tc>
        <w:tc><w:tcPr><w:tcW w:w="${valueWidthTwips}" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:spacing w:before="0" w:after="${rowSpaceAfter}"/></w:pPr>${valueRuns}</w:p></w:tc>
      </w:tr>`;
    })
    .join('');

  // Signature block XML
  let signatureXml = '';
  if (template.signature.enabled) {
    const noteCell = `<w:tc><w:tcPr><w:tcW w:w="6400" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:jc w:val="${
      template.signature.align === 'left' ? 'right' : 'left'
    }"/></w:pPr><w:r>${runPr(false, 17, textHex, fontName, true)}<w:t>${escapeXml(
      template.signature.noteText || ''
    )}</w:t></w:r></w:p></w:tc>`;
    const signCell = `<w:tc><w:tcPr><w:tcW w:w="4000" w:type="dxa"/></w:tcPr>
      <w:p><w:pPr><w:jc w:val="center"/><w:spacing w:after="560"/></w:pPr><w:r>${runPr(true, 19)}<w:t>${escapeXml(
        template.signature.title || ''
      )}</w:t></w:r></w:p>
      <w:p><w:pPr><w:jc w:val="center"/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="${textHex}"/></w:pBdr></w:pPr><w:r>${runPr(true, 19)}<w:t>${escapeXml(
        template.signature.signerName || ''
      )}</w:t></w:r></w:p>
    </w:tc>`;

    signatureXml = `<w:p><w:pPr><w:spacing w:before="140" w:after="100"/><w:pBdr><w:top w:val="dashed" w:sz="4" w:space="4" w:color="${borderHex}"/></w:pBdr></w:pPr></w:p>
      <w:tbl><w:tblPr><w:tblW w:w="10400" w:type="dxa"/></w:tblPr><w:tr>${
        template.signature.align === 'left' ? signCell + noteCell : noteCell + signCell
      }</w:tr></w:tbl>`;
  }

  // Header + Summary Strip XML
  const headerTopTable =
    headerBytes || template.showSummaryStrip
      ? `<w:tbl>
        <w:tblPr><w:tblW w:w="${pageWidthTwips}" w:type="dxa"/><w:tblBorders>${borderXml}</w:tblBorders></w:tblPr>
        ${
          headerBytes
            ? `<w:tr><w:tc><w:tcPr><w:tcW w:w="${pageWidthTwips}" w:type="dxa"/><w:tcMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar></w:tcPr>${makeDrawingXml(
                'rIdHeader',
                1,
                'HeaderBanner',
                7542000,
                1065240
              )}</w:tc></w:tr>`
            : ''
        }
        ${
          template.showSummaryStrip
            ? `<w:tr><w:tc><w:tcPr><w:tcW w:w="${pageWidthTwips}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="${cardHex}"/><w:tcMar><w:top w:w="80" w:type="dxa"/><w:left w:w="140" w:type="dxa"/><w:bottom w:w="100" w:type="dxa"/><w:right w:w="140" w:type="dxa"/></w:tcMar></w:tcPr>
              <w:tbl><w:tblPr><w:tblW w:w="11500" w:type="dxa"/></w:tblPr>
                <w:tr>
                  <w:tc><w:tcPr><w:tcW w:w="8600" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:spacing w:after="100"/></w:pPr><w:r>${runPr(true)}<w:t>${escapeXml(template.summaryLeftLabel)}</w:t></w:r></w:p><w:p><w:pPr><w:spacing w:after="0"/></w:pPr><w:r>${runPr(true, 23, textHex, 'Times New Roman')}<w:t>${escapeXml(totalAmount)}</w:t></w:r></w:p></w:tc>
                  <w:tc><w:tcPr><w:tcW w:w="2900" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:spacing w:after="100"/></w:pPr><w:r>${runPr(true)}<w:t>${escapeXml(template.summaryRightLabel)}</w:t></w:r></w:p><w:p><w:pPr><w:spacing w:after="0"/></w:pPr><w:r>${runPr(true, 23, textHex, 'Times New Roman')}<w:t>${escapeXml(data.receiptNo)}</w:t></w:r></w:p></w:tc>
                </w:tr>
              </w:tbl>
            </w:tc></w:tr>`
            : ''
        }
      </w:tbl>`
      : '';

  // Middle Frame + Inner Card Table
  const cardTable = `<w:tbl>
    <w:tblPr><w:tblW w:w="${pageWidthTwips}" w:type="dxa"/><w:tblBorders>${borderXml}</w:tblBorders></w:tblPr>
    <w:tr><w:tc><w:tcPr><w:tcW w:w="${pageWidthTwips}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="${frameHex}"/><w:tcMar><w:top w:w="140" w:type="dxa"/><w:left w:w="340" w:type="dxa"/><w:bottom w:w="140" w:type="dxa"/><w:right w:w="340" w:type="dxa"/></w:tcMar></w:tcPr>
      <w:tbl>
        <w:tblPr><w:tblW w:w="11200" w:type="dxa"/><w:tblBorders>${borderXml}</w:tblBorders></w:tblPr>
        <w:tr><w:tc><w:tcPr><w:tcW w:w="11200" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="${cardHex}"/><w:tcMar><w:top w:w="240" w:type="dxa"/><w:left w:w="400" w:type="dxa"/><w:bottom w:w="240" w:type="dxa"/><w:right w:w="400" w:type="dxa"/></w:tcMar></w:tcPr>
          ${
            template.cardTitle.trim()
              ? `<w:p><w:pPr><w:jc w:val="${template.cardTitleAlign}"/><w:spacing w:before="0" w:after="240"/></w:pPr><w:r>${runPr(true, titleSz, titleHex)}<w:t>${escapeXml(
                  template.cardTitle.trim()
                )}</w:t></w:r></w:p>`
              : ''
          }
          <w:tbl><w:tblPr><w:tblW w:w="10400" w:type="dxa"/></w:tblPr>${detailRowsXml}</w:tbl>
          ${signatureXml}
        </w:tc></w:tr>
      </w:tbl>
    </w:tc></w:tr>
  </w:tbl>`;

  const footerBlock = footerBytes
    ? makeDrawingXml('rIdFooter', 2, 'FooterBanner', 7560000, 1037880)
    : '';

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">
  <w:body>
    ${headerTopTable}
    ${cardTable}
    ${footerBlock}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="714" w:right="0" w:bottom="714" w:left="0" w:header="0" w:footer="0" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="jpeg" ContentType="image/jpeg"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );

  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join(
      ''
    )}</Relationships>`
  );

  zip.file('word/document.xml', documentXml);

  return zip.generateAsync({
    type: 'blob',
    mimeType:
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    compression: 'DEFLATE',
  });
}

export async function downloadAsDocx(
  data: ReceiptData,
  template: ReceiptTemplate = createDefaultReceiptTemplate()
): Promise<void> {
  const blob = isStandardDocxStructure(template)
    ? await buildPatchedStandardDocx(data, template)
    : await buildCustomStructuredDocx(data, template);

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
