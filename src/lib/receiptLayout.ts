import { ReceiptTemplate, TemplateRowConfig } from '../types';

export interface ComputedReceiptLayout {
  y0: number;
  hasHeader: boolean;
  headerHeight: number;
  hasSummary: boolean;
  summaryHeight: number;
  topBoxHeight: number;

  frameTop: number;
  frameHeight: number;

  cardTop: number;
  cardHeight: number;

  titleTop: number;
  rowsStartTop: number;
  rowSpacing: number;
  visibleRows: TemplateRowConfig[];

  labelX: number;
  colonX: number;
  valueX: number;

  signatureTop: number;
  signatureHeight: number;

  hasFooter: boolean;
  footerTop: number;
  footerHeight: number;

  totalBottomMm: number;
  croppedPageHeightMm: number;
}

export function computeReceiptLayout(
  template: ReceiptTemplate
): ComputedReceiptLayout {
  const y0 = 12.6;
  const hasHeader = template.headerMode !== 'hidden';
  const headerHeight = hasHeader ? 29.59 : 0;
  const hasSummary = template.showSummaryStrip;
  const summaryHeight = hasSummary ? 18.6 : 0;
  const topBoxHeight = headerHeight + summaryHeight;

  const visibleRows = template.rows.filter((r) => r.visible);
  const rowSpacing = Math.max(5.5, Math.min(14, template.rowSpacingMm || 8.24));

  const frameTop = y0 + topBoxHeight;
  const cardTopOffset = 2.02;
  const cardBottomPadding = 2.09;
  const cardTop = frameTop + cardTopOffset;

  const titleTop = cardTop + 8.36;
  const rowsStartTop = cardTop + 20.71;

  // For default 8 rows with 8.24mm spacing: 20.71 + 7*8.24 + 10.14 = 88.53mm exact!
  const rowsContentHeight =
    visibleRows.length > 0
      ? 20.71 + (visibleRows.length - 1) * rowSpacing + 10.14
      : 32;

  const signatureHeight = template.signature.enabled ? 32 : 0;
  const signatureTop = cardTop + rowsContentHeight + 2;

  const minCardHeight = visibleRows.length === 8 && Math.abs(rowSpacing - 8.24) < 0.05 && !template.signature.enabled
    ? 88.53
    : Math.max(48, rowsContentHeight + signatureHeight);

  const cardHeight =
    template.signature.enabled
      ? rowsContentHeight + signatureHeight
      : minCardHeight;

  const frameHeight = cardTopOffset + cardHeight + cardBottomPadding;

  const hasFooter = template.footerMode !== 'hidden';
  const footerHeight = hasFooter ? 28.83 : 0;
  const footerTop = frameTop + frameHeight;

  const totalBottomMm = footerTop + footerHeight;
  const croppedPageHeightMm = Math.max(195, Math.min(297, totalBottomMm + 13));

  const labelX = 14.4;
  const labelWidth = Math.max(30, Math.min(72, template.labelColumnWidthMm || 51.5));
  const colonX = labelX + labelWidth;
  const valueX = colonX + 3.53;

  return {
    y0,
    hasHeader,
    headerHeight,
    hasSummary,
    summaryHeight,
    topBoxHeight,
    frameTop,
    frameHeight,
    cardTop,
    cardHeight,
    titleTop,
    rowsStartTop,
    rowSpacing,
    visibleRows,
    labelX,
    colonX,
    valueX,
    signatureTop,
    signatureHeight,
    hasFooter,
    footerTop,
    footerHeight,
    totalBottomMm,
    croppedPageHeightMm,
  };
}
