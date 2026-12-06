import React, { useEffect, useRef, useState } from 'react';
import {
  ReceiptData,
  ReceiptTemplate,
  TemplateRowConfig,
  getCssFontFamily,
  getFormattedTotalAmount,
} from '../types';
import { computeReceiptLayout } from '../lib/receiptLayout';

interface ReceiptPreviewProps {
  data: ReceiptData;
  template: ReceiptTemplate;
  showFullA4: boolean;
}

// 1 mm = 3.7795275591 px at 96 DPI -> 210mm = 793.7px, 297mm = 1122.5px
const MM_TO_PX = 3.7795275591;
const PAGE_W_MM = 210;
const PAGE_H_FULL_MM = 297;

const mm = (val: number) => `${val * MM_TO_PX}px`;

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

export const ReceiptPreview: React.FC<ReceiptPreviewProps> = ({
  data,
  template,
  showFullA4,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const layout = computeReceiptLayout(template);
  const pageWidthPx = PAGE_W_MM * MM_TO_PX;
  const pageHeightMm = showFullA4 ? PAGE_H_FULL_MM : layout.croppedPageHeightMm;
  const pageHeightPx = pageHeightMm * MM_TO_PX;

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const updateScale = () => {
      const availableWidth = el.clientWidth;
      if (availableWidth > 0) {
        setScale(Math.min(1, availableWidth / pageWidthPx));
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [pageWidthPx]);

  const totalAmount = getFormattedTotalAmount(data);
  const ketPrefix = data.ketPrefix.trim();
  const orderNo = data.orderNo.trim();
  const bgLabel = data.bgLabel.trim();
  const bgNo = data.bgNo.trim();

  const borderPx = `${Math.max(0.5, template.borderWidthPt * 1.333).toFixed(2)}px`;
  const borderStyle = `${borderPx} solid ${template.borderColor || '#000000'}`;
  const mainFont = getCssFontFamily(template.fontFamily);
  const bodySize = `${template.bodyFontSizePt}pt`;
  const titleSize = `${template.titleFontSizePt}pt`;

  const headerImgSrc =
    template.headerMode === 'custom-image' && template.headerImageDataUrl
      ? template.headerImageDataUrl
      : '/header-bigbird.jpg';

  const footerImgSrc =
    template.footerMode === 'custom-image' && template.footerImageDataUrl
      ? template.footerImageDataUrl
      : '/footer-bigbird.jpg';

  return (
    <div ref={wrapperRef} className="w-full overflow-hidden">
      <div
        style={{
          width: `${pageWidthPx * scale}px`,
          height: `${pageHeightPx * scale}px`,
          margin: '0 auto',
        }}
      >
        <div
          className="relative bg-white shadow-lg ring-1 ring-slate-300 select-none"
          style={{
            width: `${pageWidthPx}px`,
            height: `${pageHeightPx}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            fontFamily: mainFont,
            color: template.textColor || '#000000',
          }}
        >
          {/* 1. Top Header Box (Banner + Summary Strip) */}
          {layout.topBoxHeight > 0 && (
            <div
              style={{
                position: 'absolute',
                left: mm(0.17),
                top: mm(layout.y0),
                width: mm(209.66),
                height: mm(layout.topBoxHeight),
                border: borderStyle,
                boxSizing: 'border-box',
                backgroundColor: template.cardBgColor || '#ffffff',
                overflow: 'hidden',
              }}
            >
              {/* Header Banner */}
              {layout.hasHeader && (
                <>
                  {template.headerMode === 'text' ? (
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        width: '100%',
                        height: mm(layout.headerHeight),
                        backgroundColor: template.textHeader.bgColor || '#065F46',
                        color: template.textHeader.textColor || '#FFFFFF',
                        borderLeft: `${mm(2.75)} solid ${template.textHeader.accentColor || '#10B981'}`,
                        borderBottom: `${mm(1.25)} solid ${template.textHeader.accentColor || '#10B981'}`,
                        boxSizing: 'border-box',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingLeft: mm(5.5),
                        paddingRight: mm(7),
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '20pt',
                            fontWeight: 700,
                            lineHeight: 1.15,
                            letterSpacing: '0.3px',
                          }}
                        >
                          {template.textHeader.companyName}
                        </div>
                        {template.textHeader.subtitle && (
                          <div
                            style={{
                              fontSize: '10.5pt',
                              opacity: 0.85,
                              marginTop: mm(1.2),
                            }}
                          >
                            {template.textHeader.subtitle}
                          </div>
                        )}
                      </div>
                      {template.textHeader.badgeTitle && (
                        <div
                          style={{
                            fontSize: '22pt',
                            fontWeight: 700,
                            letterSpacing: '1px',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {template.textHeader.badgeTitle}
                        </div>
                      )}
                    </div>
                  ) : (
                    <img
                      src={headerImgSrc}
                      alt="Kuitansi Header"
                      draggable={false}
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        width: '100%',
                        height: mm(layout.headerHeight),
                        objectFit: 'fill',
                      }}
                    />
                  )}
                </>
              )}

              {/* Summary Strip: Total Amount & Receipt No */}
              {layout.hasSummary && (
                <>
                  <div
                    style={{
                      position: 'absolute',
                      left: mm(1.86),
                      top: mm(layout.headerHeight + 0.61),
                      fontSize: bodySize,
                      fontWeight: 700,
                      lineHeight: 1.1,
                      color: template.textColor || '#000000',
                    }}
                  >
                    {template.summaryLeftLabel}
                  </div>
                  <div
                    style={{
                      position: 'absolute',
                      left: mm(160.5),
                      top: mm(layout.headerHeight + 0.61),
                      fontSize: bodySize,
                      fontWeight: 700,
                      lineHeight: 1.1,
                      color: template.textColor || '#000000',
                    }}
                  >
                    {template.summaryRightLabel}
                  </div>

                  {/* Values (Times New Roman Bold 11.5pt) */}
                  <div
                    style={{
                      position: 'absolute',
                      left: mm(3.89),
                      top: mm(layout.headerHeight + 9.01),
                      fontFamily: '"Times New Roman", Times, serif',
                      fontSize: '11.5pt',
                      fontWeight: 700,
                      lineHeight: 1.1,
                      whiteSpace: 'nowrap',
                      color: template.textColor || '#000000',
                    }}
                  >
                    {totalAmount}
                  </div>
                  <div
                    style={{
                      position: 'absolute',
                      left: mm(160.51),
                      top: mm(layout.headerHeight + 9.01),
                      fontFamily: '"Times New Roman", Times, serif',
                      fontSize: '11.5pt',
                      fontWeight: 700,
                      lineHeight: 1.1,
                      whiteSpace: 'nowrap',
                      color: template.textColor || '#000000',
                    }}
                  >
                    {data.receiptNo}
                  </div>
                </>
              )}
            </div>
          )}

          {/* 2. Middle Outer Frame */}
          <div
            style={{
              position: 'absolute',
              left: mm(0.17),
              top: mm(layout.frameTop),
              width: mm(209.66),
              height: mm(layout.frameHeight),
              backgroundColor: template.frameBgColor || '#BDBDBD',
              borderTop: layout.topBoxHeight === 0 ? borderStyle : 'none',
              borderLeft: borderStyle,
              borderRight: borderStyle,
              borderBottom: borderStyle,
              boxSizing: 'border-box',
            }}
          />

          {/* 3. Inner Card */}
          <div
            style={{
              position: 'absolute',
              left: mm(6.18),
              top: mm(layout.cardTop),
              width: mm(195.58),
              height: mm(layout.cardHeight),
              backgroundColor: template.cardBgColor || '#FFFFFF',
              border: borderStyle,
              boxSizing: 'border-box',
            }}
          />

          {/* 4. Card Title ("Receipt") */}
          {template.cardTitle.trim() && (
            <div
              style={{
                position: 'absolute',
                left: template.cardTitleAlign === 'left' ? mm(layout.labelX) : mm(6.18),
                width: template.cardTitleAlign === 'left' ? 'auto' : mm(195.58),
                top: mm(layout.titleTop),
                fontSize: titleSize,
                fontWeight: 700,
                lineHeight: 1.1,
                textAlign: template.cardTitleAlign,
                color: template.titleColor || '#000000',
              }}
            >
              {template.cardTitle}
            </div>
          )}

          {/* 5. Detail Rows */}
          {layout.visibleRows.map((row, idx) => {
            const topMm = layout.rowsStartTop + idx * layout.rowSpacing;
            const isKeterangan = row.key === 'keterangan';
            const value = isKeterangan ? '' : getRowValue(row, data, totalAmount);

            return (
              <React.Fragment key={row.id}>
                <div
                  style={{
                    position: 'absolute',
                    left: mm(layout.labelX),
                    top: mm(topMm),
                    fontSize: bodySize,
                    fontWeight: 700,
                    lineHeight: 1.15,
                    whiteSpace: 'nowrap',
                    color: template.textColor || '#000000',
                  }}
                >
                  {row.label}
                </div>
                <div
                  style={{
                    position: 'absolute',
                    left: mm(layout.colonX),
                    top: mm(topMm),
                    fontSize: bodySize,
                    fontWeight: 700,
                    lineHeight: 1.15,
                    color: template.textColor || '#000000',
                  }}
                >
                  :
                </div>

                {isKeterangan ? (
                  <>
                    <div
                      style={{
                        position: 'absolute',
                        left: mm(layout.valueX),
                        top: mm(topMm),
                        fontSize: bodySize,
                        lineHeight: 1.15,
                        whiteSpace: 'nowrap',
                        color: template.textColor || '#000000',
                      }}
                    >
                      {ketPrefix && (
                        <span style={{ fontWeight: 700 }}>{ketPrefix}</span>
                      )}
                      {ketPrefix && orderNo && (
                        <span style={{ display: 'inline-block', width: mm(3.2) }} />
                      )}
                      {orderNo && (
                        <span style={{ fontWeight: 400 }}>{orderNo}</span>
                      )}
                    </div>

                    {bgNo && (
                      <div
                        style={{
                          position: 'absolute',
                          left: mm(146.28),
                          top: mm(topMm + 0.3),
                          fontSize: bodySize,
                          lineHeight: 1.15,
                          whiteSpace: 'nowrap',
                          color: template.textColor || '#000000',
                        }}
                      >
                        {bgLabel && (
                          <span style={{ fontWeight: 700 }}>{bgLabel}</span>
                        )}
                        <span
                          style={{
                            position: 'absolute',
                            left: mm(16.42),
                            top: 0,
                            fontWeight: 400,
                          }}
                        >
                          {bgNo}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div
                    style={{
                      position: 'absolute',
                      left: mm(layout.valueX),
                      top: mm(topMm),
                      fontSize: bodySize,
                      fontWeight: 400,
                      lineHeight: 1.15,
                      whiteSpace: 'nowrap',
                      color: template.textColor || '#000000',
                    }}
                  >
                    {value}
                  </div>
                )}
              </React.Fragment>
            );
          })}

          {/* 6. Optional Note & Signature Block */}
          {template.signature.enabled && (
            <div
              style={{
                position: 'absolute',
                left: mm(layout.labelX),
                top: mm(layout.signatureTop),
                width: mm(195.58 - (layout.labelX - 6.18) * 2),
                height: mm(layout.signatureHeight - 4),
                borderTop: `1px dashed ${template.borderColor || '#000000'}40`,
                paddingTop: mm(2.5),
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent:
                  template.signature.align === 'left' ? 'flex-start' : 'space-between',
                gap: mm(6),
                boxSizing: 'border-box',
                color: template.textColor || '#000000',
              }}
            >
              {template.signature.align === 'right' && (
                <div
                  style={{
                    maxWidth: mm(110),
                    fontSize: '8.5pt',
                    fontStyle: 'italic',
                    opacity: 0.78,
                    lineHeight: 1.35,
                  }}
                >
                  {template.signature.noteText}
                </div>
              )}

              <div
                style={{
                  minWidth: mm(52),
                  textAlign: 'center',
                  fontSize: '9.5pt',
                  lineHeight: 1.2,
                }}
              >
                <div style={{ fontWeight: 600 }}>{template.signature.title}</div>
                <div style={{ height: mm(13) }} />
                <div
                  style={{
                    borderBottom: `1px solid ${template.textColor || '#000000'}`,
                    paddingBottom: mm(0.8),
                    fontWeight: 700,
                  }}
                >
                  {template.signature.signerName}
                </div>
              </div>

              {template.signature.align === 'left' && template.signature.noteText && (
                <div
                  style={{
                    flex: 1,
                    fontSize: '8.5pt',
                    fontStyle: 'italic',
                    opacity: 0.78,
                    lineHeight: 1.35,
                    textAlign: 'right',
                  }}
                >
                  {template.signature.noteText}
                </div>
              )}
            </div>
          )}

          {/* 7. Bottom Footer Banner */}
          {layout.hasFooter && (
            <>
              {template.footerMode === 'text' ? (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: mm(layout.footerTop),
                    width: mm(210),
                    height: mm(layout.footerHeight),
                    backgroundColor: template.textFooter.bgColor || '#F8FAFC',
                    color: template.textFooter.textColor || '#1E293B',
                    borderTop: `${mm(1.25)} solid ${template.textFooter.accentColor || '#065F46'}`,
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: `0 ${mm(10)}`,
                    gap: mm(0.8),
                  }}
                >
                  {template.textFooter.companyName && (
                    <div style={{ fontSize: '10.5pt', fontWeight: 700, lineHeight: 1.2 }}>
                      {template.textFooter.companyName}
                    </div>
                  )}
                  {template.textFooter.addressLine1 && (
                    <div style={{ fontSize: '8.5pt', opacity: 0.9, lineHeight: 1.2 }}>
                      {template.textFooter.addressLine1}
                    </div>
                  )}
                  {template.textFooter.addressLine2 && (
                    <div style={{ fontSize: '8.5pt', opacity: 0.9, lineHeight: 1.2 }}>
                      {template.textFooter.addressLine2}
                    </div>
                  )}
                  {template.textFooter.contactInfo && (
                    <div style={{ fontSize: '8pt', fontWeight: 600, opacity: 0.85, lineHeight: 1.2 }}>
                      {template.textFooter.contactInfo}
                    </div>
                  )}
                </div>
              ) : (
                <img
                  src={footerImgSrc}
                  alt="Kuitansi Footer"
                  draggable={false}
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: mm(layout.footerTop),
                    width: mm(210),
                    height: mm(layout.footerHeight),
                    objectFit: 'fill',
                  }}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
