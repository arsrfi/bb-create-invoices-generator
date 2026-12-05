import React, { useEffect, useRef, useState } from 'react';
import { ReceiptData, getFormattedTotalAmount } from '../types';

interface ReceiptPreviewProps {
  data: ReceiptData;
  showFullA4: boolean;
}

// 1 mm = 3.7795275591 px at 96 DPI -> 210mm = 793.7px, 297mm = 1122.5px
const MM_TO_PX = 3.7795275591;
const PAGE_W_MM = 210;
const PAGE_H_FULL_MM = 297;
const PAGE_H_CROPPED_MM = 195; // Receipt ends around 182.2mm; 195mm gives neat bottom margin

const mm = (val: number) => `${val * MM_TO_PX}px`;

export const ReceiptPreview: React.FC<ReceiptPreviewProps> = ({
  data,
  showFullA4,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const pageWidthPx = PAGE_W_MM * MM_TO_PX;
  const pageHeightMm = showFullA4 ? PAGE_H_FULL_MM : PAGE_H_CROPPED_MM;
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

  const y0 = 12.6;
  const totalAmount = getFormattedTotalAmount(data);
  const ketPrefix = data.ketPrefix.trim();
  const orderNo = data.orderNo.trim();
  const bgLabel = data.bgLabel.trim();
  const bgNo = data.bgNo.trim();

  const detailRows: Array<{
    label: string;
    topMm: number;
    value?: string;
    isKeterangan?: boolean;
  }> = [
    { label: 'Receipt Number', topMm: y0 + 70.92, value: data.receiptNo },
    { label: 'Nama Pemesan', topMm: y0 + 79.13, value: data.namaPemesan },
    { label: 'Perusahaan', topMm: y0 + 87.35, value: data.perusahaan },
    { label: 'Total Amount', topMm: y0 + 95.74, value: totalAmount },
    { label: 'Keterangan Pembayaran', topMm: y0 + 103.86, isKeterangan: true },
    { label: 'Jenis Bus', topMm: y0 + 112.08, value: data.jenisBus },
    { label: 'Tgl/Jam Pakai', topMm: y0 + 120.38, value: data.tglJamPakai },
    { label: 'Tanggal', topMm: y0 + 128.59, value: data.tanggal },
  ];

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
            fontFamily: 'Arial, Helvetica, sans-serif',
            color: '#000000',
          }}
        >
          {/* 1. Top Header Box (Banner + Summary Strip) */}
          <div
            style={{
              position: 'absolute',
              left: mm(0.17),
              top: mm(y0),
              width: mm(209.66),
              height: mm(48.19),
              border: '1.3px solid #000000',
              boxSizing: 'border-box',
              backgroundColor: '#ffffff',
            }}
          >
            <img
              src="/header-bigbird.jpg"
              alt="Bigbird Kuitansi Header"
              draggable={false}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: '100%',
                height: mm(29.59),
                objectFit: 'fill',
              }}
            />

            {/* Total Amount & Receipt No Labels */}
            <div
              style={{
                position: 'absolute',
                left: mm(1.86),
                top: mm(30.2),
                fontSize: '10.5pt',
                fontWeight: 700,
                lineHeight: 1.1,
              }}
            >
              Total Amount
            </div>
            <div
              style={{
                position: 'absolute',
                left: mm(160.5),
                top: mm(30.2),
                fontSize: '10.5pt',
                fontWeight: 700,
                lineHeight: 1.1,
              }}
            >
              Receipt No
            </div>

            {/* Total Amount & Receipt No Values (Times New Roman Bold 11.5pt) */}
            <div
              style={{
                position: 'absolute',
                left: mm(3.89),
                top: mm(38.6),
                fontFamily: '"Times New Roman", Times, serif',
                fontSize: '11.5pt',
                fontWeight: 700,
                lineHeight: 1.1,
                whiteSpace: 'nowrap',
              }}
            >
              {totalAmount}
            </div>
            <div
              style={{
                position: 'absolute',
                left: mm(160.51),
                top: mm(38.6),
                fontFamily: '"Times New Roman", Times, serif',
                fontSize: '11.5pt',
                fontWeight: 700,
                lineHeight: 1.1,
                whiteSpace: 'nowrap',
              }}
            >
              {data.receiptNo}
            </div>
          </div>

          {/* 2. Middle Gray Frame */}
          <div
            style={{
              position: 'absolute',
              left: mm(0.17),
              top: mm(y0 + 48.19),
              width: mm(209.66),
              height: mm(92.64),
              backgroundColor: '#BDBDBD',
              borderLeft: '1.3px solid #000000',
              borderRight: '1.3px solid #000000',
              borderBottom: '1.3px solid #000000',
              boxSizing: 'border-box',
            }}
          />

          {/* 3. Inner White Card */}
          <div
            style={{
              position: 'absolute',
              left: mm(6.18),
              top: mm(y0 + 50.21),
              width: mm(195.58),
              height: mm(88.53),
              backgroundColor: '#FFFFFF',
              border: '1.3px solid #000000',
              boxSizing: 'border-box',
            }}
          />

          {/* 4. "Receipt" Title */}
          <div
            style={{
              position: 'absolute',
              left: mm(95.29),
              top: mm(y0 + 58.57),
              fontSize: '13.5pt',
              fontWeight: 700,
              lineHeight: 1.1,
            }}
          >
            Receipt
          </div>

          {/* 5. 8 Detail Rows */}
          {detailRows.map((row) => (
            <React.Fragment key={row.label}>
              <div
                style={{
                  position: 'absolute',
                  left: mm(14.4),
                  top: mm(row.topMm),
                  fontSize: '10.5pt',
                  fontWeight: 700,
                  lineHeight: 1.15,
                  whiteSpace: 'nowrap',
                }}
              >
                {row.label}
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: mm(65.89),
                  top: mm(row.topMm),
                  fontSize: '10.5pt',
                  fontWeight: 700,
                  lineHeight: 1.15,
                }}
              >
                :
              </div>

              {row.isKeterangan ? (
                <>
                  <div
                    style={{
                      position: 'absolute',
                      left: mm(69.42),
                      top: mm(row.topMm),
                      fontSize: '10.5pt',
                      lineHeight: 1.15,
                      whiteSpace: 'nowrap',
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
                        top: mm(row.topMm + 0.3),
                        fontSize: '10.5pt',
                        lineHeight: 1.15,
                        whiteSpace: 'nowrap',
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
                    left: mm(69.42),
                    top: mm(row.topMm),
                    fontSize: '10.5pt',
                    fontWeight: 400,
                    lineHeight: 1.15,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {row.value}
                </div>
              )}
            </React.Fragment>
          ))}

          {/* 6. Bottom Footer Banner */}
          <img
            src="/footer-bigbird.jpg"
            alt="PT. Big Bird Pusaka Footer"
            draggable={false}
            style={{
              position: 'absolute',
              left: 0,
              top: mm(y0 + 140.83),
              width: mm(210),
              height: mm(28.83),
              objectFit: 'fill',
            }}
          />
        </div>
      </div>
    </div>
  );
};

