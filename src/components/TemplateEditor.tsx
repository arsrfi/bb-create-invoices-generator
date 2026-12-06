import React, { useRef, useState } from 'react';
import {
  Palette,
  Image as ImageIcon,
  ListOrdered,
  FileSignature,
  Plus,
  Copy,
  Trash2,
  RotateCcw,
  Upload,
  Download,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  Maximize2,
  Minimize2,
  FileDown,
  FileText,
  Sparkles,
} from 'lucide-react';
import {
  BannerMode,
  DEFAULT_RECEIPT_DATA,
  ReceiptData,
  ReceiptTemplate,
  TemplateFontFamily,
  TemplateRowConfig,
  createDefaultReceiptTemplate,
} from '../types';
import { compressBannerImage, normalizeTemplate } from '../lib/storage';
import { ReceiptPreview } from './ReceiptPreview';

interface TemplateEditorProps {
  templates: ReceiptTemplate[];
  activeTemplate: ReceiptTemplate;
  formData: ReceiptData;
  busyAction: 'pdf' | 'docx' | null;
  onSelectTemplate: (id: string) => void;
  onUpdateActiveTemplate: (updated: ReceiptTemplate) => void;
  onCreateTemplate: (template: ReceiptTemplate) => void;
  onDeleteTemplate: (id: string) => void;
  onBackToEditor: () => void;
  onDownloadPdf: (previewData: ReceiptData) => void;
  onDownloadDocx: (previewData: ReceiptData) => void;
  onNotify: (msg: string) => void;
}

type EditorTab = 'branding' | 'rows' | 'style' | 'signature';

const COLOR_THEMES = [
  {
    name: 'Bigbird Classic',
    frameBgColor: '#BDBDBD',
    cardBgColor: '#FFFFFF',
    borderColor: '#000000',
    titleColor: '#000000',
    textColor: '#000000',
  },
  {
    name: 'Emerald Modern',
    frameBgColor: '#D1FAE5',
    cardBgColor: '#FFFFFF',
    borderColor: '#065F46',
    titleColor: '#065F46',
    textColor: '#0F172A',
  },
  {
    name: 'Ocean Blue',
    frameBgColor: '#DBEAFE',
    cardBgColor: '#FFFFFF',
    borderColor: '#1E3A8A',
    titleColor: '#1E3A8A',
    textColor: '#0F172A',
  },
  {
    name: 'Minimalist Clean',
    frameBgColor: '#F1F5F9',
    cardBgColor: '#FFFFFF',
    borderColor: '#475569',
    titleColor: '#0F172A',
    textColor: '#1E293B',
  },
  {
    name: 'Warm Gold',
    frameBgColor: '#FEF3C7',
    cardBgColor: '#FFFFFF',
    borderColor: '#92400E',
    titleColor: '#78350F',
    textColor: '#1C1917',
  },
];

export const TemplateEditor: React.FC<TemplateEditorProps> = ({
  templates,
  activeTemplate,
  formData,
  busyAction,
  onSelectTemplate,
  onUpdateActiveTemplate,
  onCreateTemplate,
  onDeleteTemplate,
  onBackToEditor,
  onDownloadPdf,
  onDownloadDocx,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('branding');
  const [showFullA4, setShowFullA4] = useState(false);

  const hasFormData = Boolean(
    formData.receiptNo || formData.namaPemesan || formData.amountNumber
  );
  const [useSampleData, setUseSampleData] = useState(!hasFormData);

  const [newRowLabel, setNewRowLabel] = useState('');
  const [newRowDefault, setNewRowDefault] = useState('');

  const headerFileRef = useRef<HTMLInputElement>(null);
  const footerFileRef = useRef<HTMLInputElement>(null);
  const importJsonRef = useRef<HTMLInputElement>(null);

  const previewData = useSampleData ? DEFAULT_RECEIPT_DATA : formData;

  const patchTemplate = (patch: Partial<ReceiptTemplate>) => {
    onUpdateActiveTemplate({
      ...activeTemplate,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDuplicate = () => {
    const copy: ReceiptTemplate = {
      ...activeTemplate,
      id: `tpl-${Date.now()}`,
      name: `${activeTemplate.name} (Salinan)`,
      updatedAt: new Date().toISOString(),
      rows: activeTemplate.rows.map((r) => ({ ...r })),
      textHeader: { ...activeTemplate.textHeader },
      textFooter: { ...activeTemplate.textFooter },
      signature: { ...activeTemplate.signature },
    };
    onCreateTemplate(copy);
    onNotify(`Template "${copy.name}" dibuat`);
  };

  const handleNewBlank = () => {
    const fresh = createDefaultReceiptTemplate(
      `tpl-${Date.now()}`,
      `Template Baru ${templates.length + 1}`
    );
    fresh.headerMode = 'text';
    fresh.footerMode = 'text';
    onCreateTemplate(fresh);
    onNotify(`Template "${fresh.name}" dibuat`);
  };

  const handleResetActive = () => {
    const reset = createDefaultReceiptTemplate(
      activeTemplate.id,
      activeTemplate.name
    );
    onUpdateActiveTemplate(reset);
    onNotify('Pengaturan template dikembalikan ke Default Bigbird');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(activeTemplate, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = activeTemplate.name.replace(/[\\/:*?"<>|]/g, '-');
    a.download = `template-kuitansi-${safeName}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify('File JSON template berhasil diunduh');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const imported = normalizeTemplate({
        ...parsed,
        id: `tpl-${Date.now()}`,
        name: parsed.name ? `${parsed.name} (Import)` : 'Template Import',
      });
      onCreateTemplate(imported);
      onNotify(`Template "${imported.name}" berhasil diimpor`);
    } catch {
      onNotify('Gagal mengimpor file JSON template');
    }
  };

  const handleBannerUpload = async (
    target: 'header' | 'footer',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressBannerImage(file, 1400, 0.86);
      if (target === 'header') {
        patchTemplate({
          headerMode: 'custom-image',
          headerImageDataUrl: dataUrl,
        });
        onNotify('Gambar header berhasil diunggah');
      } else {
        patchTemplate({
          footerMode: 'custom-image',
          footerImageDataUrl: dataUrl,
        });
        onNotify('Gambar footer berhasil diunggah');
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memuat gambar');
    }
  };

  const updateRow = (rowId: string, patch: Partial<TemplateRowConfig>) => {
    patchTemplate({
      rows: activeTemplate.rows.map((r) =>
        r.id === rowId ? { ...r, ...patch } : r
      ),
    });
  };

  const moveRow = (rowId: string, dir: 'up' | 'down') => {
    const idx = activeTemplate.rows.findIndex((r) => r.id === rowId);
    if (idx === -1) return;
    const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= activeTemplate.rows.length) return;
    const next = [...activeTemplate.rows];
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    patchTemplate({ rows: next });
  };

  const deleteCustomRow = (rowId: string) => {
    patchTemplate({
      rows: activeTemplate.rows.filter((r) => r.id !== rowId),
    });
    onNotify('Baris kustom dihapus');
  };

  const handleAddCustomRow = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newRowLabel.trim();
    if (!label) return;
    const newRow: TemplateRowConfig = {
      id: `custom-${Date.now()}`,
      key: 'custom',
      label,
      visible: true,
      defaultValue: newRowDefault.trim(),
    };
    patchTemplate({ rows: [...activeTemplate.rows, newRow] });
    setNewRowLabel('');
    setNewRowDefault('');
    onNotify(`Baris "${label}" ditambahkan ke template`);
  };

  const bannerModes: Array<{ value: BannerMode; label: string }> = [
    { value: 'default', label: 'Default Bigbird' },
    { value: 'custom-image', label: 'Upload Gambar' },
    { value: 'text', label: 'Teks Kustom' },
    { value: 'hidden', label: 'Sembunyikan' },
  ];

  return (
    <div className="space-y-5">
      {/* Top Template Selector & Actions Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 sm:text-lg">
                Template Editor Kuitansi
              </h2>
              <p className="text-xs text-slate-500">
                Ubah kop header/footer, label baris, warna, font, dan tanda tangan. Tersimpan otomatis di browser.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToEditor}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Pakai & Kembali ke Form
          </button>
        </div>

        {/* Saved Templates Strip */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <div className="flex min-w-[200px] flex-1 flex-wrap items-center gap-2">
            <select
              value={activeTemplate.id}
              onChange={(e) => onSelectTemplate(e.target.value)}
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
            >
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={activeTemplate.name}
              onChange={(e) => patchTemplate({ name: e.target.value })}
              placeholder="Nama template..."
              className="min-w-[160px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none sm:max-w-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleNewBlank}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Baru
            </button>
            <button
              type="button"
              onClick={handleDuplicate}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Copy className="h-3.5 w-3.5" />
              Duplikat
            </button>
            <button
              type="button"
              onClick={handleResetActive}
              title="Reset template aktif ke Default Bigbird"
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              title="Ekspor template ke file JSON"
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Ekspor
            </button>
            <button
              type="button"
              onClick={() => importJsonRef.current?.click()}
              title="Impor template dari file JSON"
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              Impor
            </button>
            <input
              ref={importJsonRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              className="hidden"
            />
            {templates.length > 1 && (
              <button
                type="button"
                onClick={() => onDeleteTemplate(activeTemplate.id)}
                title="Hapus template ini"
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Split Grid: Controls (left) + Live Preview (right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Controls */}
        <section className="space-y-4 lg:col-span-5">
          {/* Sub-tabs */}
          <div className="grid grid-cols-4 gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
            {[
              { id: 'branding' as EditorTab, label: 'Kop & Footer', icon: ImageIcon },
              { id: 'rows' as EditorTab, label: 'Baris Data', icon: ListOrdered },
              { id: 'style' as EditorTab, label: 'Warna & Gaya', icon: Palette },
              { id: 'signature' as EditorTab, label: 'Catatan & TTD', icon: FileSignature },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] font-semibold transition ${
                    isActive
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Panel */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            {/* TAB 1: HEADER & FOOTER */}
            {activeTab === 'branding' && (
              <div className="space-y-6">
                {/* Header Section */}
                <div className="space-y-3">
                  <div className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                    Header / Kop Atas
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {bannerModes.map((m) => (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => patchTemplate({ headerMode: m.value })}
                        className={`cursor-pointer rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                          activeTemplate.headerMode === m.value
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {activeTemplate.headerMode === 'custom-image' && (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3.5 text-center">
                      {activeTemplate.headerImageDataUrl ? (
                        <img
                          src={activeTemplate.headerImageDataUrl}
                          alt="Header Preview"
                          className="mb-2.5 max-h-20 w-full rounded-lg border border-slate-200 object-contain bg-white"
                        />
                      ) : (
                        <p className="mb-2 text-xs text-slate-500">
                          Belum ada gambar header kustom (disarankan rasio lebar ~7:1, mis. 1400×200 px)
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => headerFileRef.current?.click()}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Pilih Gambar Header
                      </button>
                      <input
                        ref={headerFileRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleBannerUpload('header', e)}
                        className="hidden"
                      />
                    </div>
                  )}

                  {activeTemplate.headerMode === 'text' && (
                    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          Nama Perusahaan / Brand
                        </label>
                        <input
                          type="text"
                          value={activeTemplate.textHeader.companyName}
                          onChange={(e) =>
                            patchTemplate({
                              textHeader: {
                                ...activeTemplate.textHeader,
                                companyName: e.target.value,
                              },
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                            Subjudul / Tagline
                          </label>
                          <input
                            type="text"
                            value={activeTemplate.textHeader.subtitle}
                            onChange={(e) =>
                              patchTemplate({
                                textHeader: {
                                  ...activeTemplate.textHeader,
                                  subtitle: e.target.value,
                                },
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                            Judul Kanan
                          </label>
                          <input
                            type="text"
                            value={activeTemplate.textHeader.badgeTitle}
                            onChange={(e) =>
                              patchTemplate({
                                textHeader: {
                                  ...activeTemplate.textHeader,
                                  badgeTitle: e.target.value,
                                },
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <label className="text-[11px] font-medium text-slate-600">
                          Background
                          <input
                            type="color"
                            value={activeTemplate.textHeader.bgColor}
                            onChange={(e) =>
                              patchTemplate({
                                textHeader: {
                                  ...activeTemplate.textHeader,
                                  bgColor: e.target.value,
                                },
                              })
                            }
                            className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
                          />
                        </label>
                        <label className="text-[11px] font-medium text-slate-600">
                          Teks
                          <input
                            type="color"
                            value={activeTemplate.textHeader.textColor}
                            onChange={(e) =>
                              patchTemplate({
                                textHeader: {
                                  ...activeTemplate.textHeader,
                                  textColor: e.target.value,
                                },
                              })
                            }
                            className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
                          />
                        </label>
                        <label className="text-[11px] font-medium text-slate-600">
                          Aksen
                          <input
                            type="color"
                            value={activeTemplate.textHeader.accentColor}
                            onChange={(e) =>
                              patchTemplate({
                                textHeader: {
                                  ...activeTemplate.textHeader,
                                  accentColor: e.target.value,
                                },
                              })
                            }
                            className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer Section */}
                <div className="space-y-3 border-t border-slate-100 pt-5">
                  <div className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                    Footer / Alamat Bawah
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {bannerModes.map((m) => (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => patchTemplate({ footerMode: m.value })}
                        className={`cursor-pointer rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                          activeTemplate.footerMode === m.value
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {activeTemplate.footerMode === 'custom-image' && (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3.5 text-center">
                      {activeTemplate.footerImageDataUrl ? (
                        <img
                          src={activeTemplate.footerImageDataUrl}
                          alt="Footer Preview"
                          className="mb-2.5 max-h-20 w-full rounded-lg border border-slate-200 object-contain bg-white"
                        />
                      ) : (
                        <p className="mb-2 text-xs text-slate-500">
                          Belum ada gambar footer kustom (disarankan rasio lebar ~7:1)
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => footerFileRef.current?.click()}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Pilih Gambar Footer
                      </button>
                      <input
                        ref={footerFileRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleBannerUpload('footer', e)}
                        className="hidden"
                      />
                    </div>
                  )}

                  {activeTemplate.footerMode === 'text' && (
                    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          Nama Perusahaan
                        </label>
                        <input
                          type="text"
                          value={activeTemplate.textFooter.companyName}
                          onChange={(e) =>
                            patchTemplate({
                              textFooter: {
                                ...activeTemplate.textFooter,
                                companyName: e.target.value,
                              },
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          Alamat Baris 1
                        </label>
                        <input
                          type="text"
                          value={activeTemplate.textFooter.addressLine1}
                          onChange={(e) =>
                            patchTemplate({
                              textFooter: {
                                ...activeTemplate.textFooter,
                                addressLine1: e.target.value,
                              },
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          Alamat Baris 2 (Opsional)
                        </label>
                        <input
                          type="text"
                          value={activeTemplate.textFooter.addressLine2}
                          onChange={(e) =>
                            patchTemplate({
                              textFooter: {
                                ...activeTemplate.textFooter,
                                addressLine2: e.target.value,
                              },
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          Kontak / Website / Email
                        </label>
                        <input
                          type="text"
                          value={activeTemplate.textFooter.contactInfo}
                          onChange={(e) =>
                            patchTemplate({
                              textFooter: {
                                ...activeTemplate.textFooter,
                                contactInfo: e.target.value,
                              },
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <label className="text-[11px] font-medium text-slate-600">
                          Background
                          <input
                            type="color"
                            value={activeTemplate.textFooter.bgColor}
                            onChange={(e) =>
                              patchTemplate({
                                textFooter: {
                                  ...activeTemplate.textFooter,
                                  bgColor: e.target.value,
                                },
                              })
                            }
                            className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
                          />
                        </label>
                        <label className="text-[11px] font-medium text-slate-600">
                          Teks
                          <input
                            type="color"
                            value={activeTemplate.textFooter.textColor}
                            onChange={(e) =>
                              patchTemplate({
                                textFooter: {
                                  ...activeTemplate.textFooter,
                                  textColor: e.target.value,
                                },
                              })
                            }
                            className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
                          />
                        </label>
                        <label className="text-[11px] font-medium text-slate-600">
                          Garis Atas
                          <input
                            type="color"
                            value={activeTemplate.textFooter.accentColor}
                            onChange={(e) =>
                              patchTemplate({
                                textFooter: {
                                  ...activeTemplate.textFooter,
                                  accentColor: e.target.value,
                                },
                              })
                            }
                            className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: JUDUL & BARIS DATA */}
            {activeTab === 'rows' && (
              <div className="space-y-5">
                {/* Summary Strip */}
                <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <label className="flex cursor-pointer items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">
                      Strip Ringkasan Atas (Total & No)
                    </span>
                    <input
                      type="checkbox"
                      checked={activeTemplate.showSummaryStrip}
                      onChange={(e) =>
                        patchTemplate({ showSummaryStrip: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                    />
                  </label>
                  {activeTemplate.showSummaryStrip && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <label className="mb-1 block text-[11px] text-slate-500">
                          Label Kiri
                        </label>
                        <input
                          type="text"
                          value={activeTemplate.summaryLeftLabel}
                          onChange={(e) =>
                            patchTemplate({ summaryLeftLabel: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-slate-500">
                          Label Kanan
                        </label>
                        <input
                          type="text"
                          value={activeTemplate.summaryRightLabel}
                          onChange={(e) =>
                            patchTemplate({ summaryRightLabel: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Title */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Judul Kotak Kuitansi
                    </label>
                    <input
                      type="text"
                      value={activeTemplate.cardTitle}
                      onChange={(e) =>
                        patchTemplate({ cardTitle: e.target.value })
                      }
                      placeholder="Contoh: Receipt / KUITANSI"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Posisi
                    </label>
                    <select
                      value={activeTemplate.cardTitleAlign}
                      onChange={(e) =>
                        patchTemplate({
                          cardTitleAlign: e.target.value as 'center' | 'left',
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="center">Tengah</option>
                      <option value="left">Kiri</option>
                    </select>
                  </div>
                </div>

                {/* Rows List */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-700">
                    Daftar Baris Detail ({activeTemplate.rows.filter((r) => r.visible).length} aktif)
                  </div>
                  <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                    {activeTemplate.rows.map((row, idx) => (
                      <div
                        key={row.id}
                        className={`rounded-xl border p-2.5 transition ${
                          row.visible
                            ? 'border-slate-200 bg-white'
                            : 'border-slate-100 bg-slate-50 opacity-60'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateRow(row.id, { visible: !row.visible })}
                            title={row.visible ? 'Sembunyikan baris' : 'Tampilkan baris'}
                            className={`cursor-pointer rounded-md p-1 transition ${
                              row.visible
                                ? 'text-emerald-700 hover:bg-emerald-50'
                                : 'text-slate-400 hover:bg-slate-200'
                            }`}
                          >
                            {row.visible ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5" />
                            )}
                          </button>

                          <input
                            type="text"
                            value={row.label}
                            onChange={(e) =>
                              updateRow(row.id, { label: e.target.value })
                            }
                            className="min-w-0 flex-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none"
                          />

                          <button
                            type="button"
                            onClick={() => moveRow(row.id, 'up')}
                            disabled={idx === 0}
                            className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveRow(row.id, 'down')}
                            disabled={idx === activeTemplate.rows.length - 1}
                            className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>

                          {row.key === 'custom' && (
                            <button
                              type="button"
                              onClick={() => deleteCustomRow(row.id)}
                              title="Hapus baris kustom"
                              className="cursor-pointer rounded p-1 text-red-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        {row.key === 'custom' && (
                          <div className="mt-1.5 pl-6">
                            <input
                              type="text"
                              value={row.defaultValue || ''}
                              onChange={(e) =>
                                updateRow(row.id, { defaultValue: e.target.value })
                              }
                              placeholder="Nilai default baris kustom..."
                              className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-700 focus:border-emerald-600 focus:bg-white focus:outline-none"
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Add Custom Row */}
                <form
                  onSubmit={handleAddCustomRow}
                  className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3"
                >
                  <div className="text-xs font-bold text-emerald-900">
                    + Tambah Baris Kustom
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={newRowLabel}
                      onChange={(e) => setNewRowLabel(e.target.value)}
                      placeholder="Label (mis. Metode Bayar)"
                      className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newRowDefault}
                      onChange={(e) => setNewRowDefault(e.target.value)}
                      placeholder="Isi default (mis. Transfer BCA)"
                      className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambahkan Baris
                  </button>
                </form>
              </div>
            )}

            {/* TAB 3: WARNA & GAYA */}
            {activeTab === 'style' && (
              <div className="space-y-5">
                {/* Quick Color Themes */}
                <div>
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                    Tema Warna Cepat
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {COLOR_THEMES.map((theme) => (
                      <button
                        key={theme.name}
                        type="button"
                        onClick={() =>
                          patchTemplate({
                            frameBgColor: theme.frameBgColor,
                            cardBgColor: theme.cardBgColor,
                            borderColor: theme.borderColor,
                            titleColor: theme.titleColor,
                            textColor: theme.textColor,
                          })
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-emerald-400 hover:bg-white"
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-slate-300"
                          style={{ backgroundColor: theme.frameBgColor }}
                        />
                        {theme.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Individual Colors */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {[
                    { key: 'frameBgColor' as const, label: 'Bingkai Luar' },
                    { key: 'cardBgColor' as const, label: 'Latar Kartu' },
                    { key: 'borderColor' as const, label: 'Garis Border' },
                    { key: 'titleColor' as const, label: 'Warna Judul' },
                    { key: 'textColor' as const, label: 'Warna Teks' },
                  ].map((c) => (
                    <label
                      key={c.key}
                      className="block rounded-xl border border-slate-200 bg-slate-50 p-2 text-[11px] font-semibold text-slate-600"
                    >
                      {c.label}
                      <div className="mt-1 flex items-center gap-1.5">
                        <input
                          type="color"
                          value={activeTemplate[c.key]}
                          onChange={(e) =>
                            patchTemplate({ [c.key]: e.target.value })
                          }
                          className="h-7 w-9 cursor-pointer rounded border border-slate-300"
                        />
                        <span className="font-mono text-[10px] uppercase text-slate-500">
                          {activeTemplate[c.key]}
                        </span>
                      </div>
                    </label>
                  ))}
                </div>

                {/* Typography */}
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Jenis Font Utama
                    </label>
                    <select
                      value={activeTemplate.fontFamily}
                      onChange={(e) =>
                        patchTemplate({
                          fontFamily: e.target.value as TemplateFontFamily,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="helvetica">Arial / Helvetica (Default)</option>
                      <option value="times">Times New Roman (Klasik)</option>
                      <option value="courier">Courier New (Monospace)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600">
                        <span>Ukuran Judul</span>
                        <span>{activeTemplate.titleFontSizePt} pt</span>
                      </label>
                      <input
                        type="range"
                        min={10}
                        max={20}
                        step={0.5}
                        value={activeTemplate.titleFontSizePt}
                        onChange={(e) =>
                          patchTemplate({
                            titleFontSizePt: Number(e.target.value),
                          })
                        }
                        className="w-full accent-emerald-700"
                      />
                    </div>
                    <div>
                      <label className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600">
                        <span>Ukuran Teks Isi</span>
                        <span>{activeTemplate.bodyFontSizePt} pt</span>
                      </label>
                      <input
                        type="range"
                        min={8.5}
                        max={13}
                        step={0.5}
                        value={activeTemplate.bodyFontSizePt}
                        onChange={(e) =>
                          patchTemplate({
                            bodyFontSizePt: Number(e.target.value),
                          })
                        }
                        className="w-full accent-emerald-700"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600">
                        <span>Jarak Antar Baris</span>
                        <span>{activeTemplate.rowSpacingMm.toFixed(1)} mm</span>
                      </label>
                      <input
                        type="range"
                        min={6}
                        max={12}
                        step={0.2}
                        value={activeTemplate.rowSpacingMm}
                        onChange={(e) =>
                          patchTemplate({
                            rowSpacingMm: Number(e.target.value),
                          })
                        }
                        className="w-full accent-emerald-700"
                      />
                    </div>
                    <div>
                      <label className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600">
                        <span>Lebar Kolom Label</span>
                        <span>{activeTemplate.labelColumnWidthMm.toFixed(0)} mm</span>
                      </label>
                      <input
                        type="range"
                        min={36}
                        max={68}
                        step={1}
                        value={activeTemplate.labelColumnWidthMm}
                        onChange={(e) =>
                          patchTemplate({
                            labelColumnWidthMm: Number(e.target.value),
                          })
                        }
                        className="w-full accent-emerald-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600">
                      <span>Ketebalan Garis Border</span>
                      <span>{activeTemplate.borderWidthPt.toFixed(1)} pt</span>
                    </label>
                    <input
                      type="range"
                      min={0.5}
                      max={2.5}
                      step={0.25}
                      value={activeTemplate.borderWidthPt}
                      onChange={(e) =>
                        patchTemplate({
                          borderWidthPt: Number(e.target.value),
                        })
                      }
                      className="w-full accent-emerald-700"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: CATATAN & TANDA TANGAN */}
            {activeTab === 'signature' && (
              <div className="space-y-4">
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div>
                    <div className="text-xs font-bold text-slate-800">
                      Tampilkan Blok Catatan & Tanda Tangan
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Menambahkan area catatan kaki dan kolom tanda tangan di dalam kartu kuitansi
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={activeTemplate.signature.enabled}
                    onChange={(e) =>
                      patchTemplate({
                        signature: {
                          ...activeTemplate.signature,
                          enabled: e.target.checked,
                        },
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                  />
                </label>

                {activeTemplate.signature.enabled && (
                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Catatan Kaki (Opsional)
                      </label>
                      <textarea
                        rows={2}
                        value={activeTemplate.signature.noteText}
                        onChange={(e) =>
                          patchTemplate({
                            signature: {
                              ...activeTemplate.signature,
                              noteText: e.target.value,
                            },
                          })
                        }
                        placeholder="Contoh: Pembayaran yang sudah diterima tidak dapat dikembalikan."
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Judul Tanda Tangan
                        </label>
                        <input
                          type="text"
                          value={activeTemplate.signature.title}
                          onChange={(e) =>
                            patchTemplate({
                              signature: {
                                ...activeTemplate.signature,
                                title: e.target.value,
                              },
                            })
                          }
                          placeholder="Hormat Kami,"
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Nama / Jabatan
                        </label>
                        <input
                          type="text"
                          value={activeTemplate.signature.signerName}
                          onChange={(e) =>
                            patchTemplate({
                              signature: {
                                ...activeTemplate.signature,
                                signerName: e.target.value,
                              },
                            })
                          }
                          placeholder="Bagian Keuangan"
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Posisi Tanda Tangan
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(['right', 'left'] as const).map((align) => (
                          <button
                            key={align}
                            type="button"
                            onClick={() =>
                              patchTemplate({
                                signature: {
                                  ...activeTemplate.signature,
                                  align,
                                },
                              })
                            }
                            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                              activeTemplate.signature.align === align
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {align === 'right' ? 'Sebelah Kanan' : 'Sebelah Kiri'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right Live Preview */}
        <section className="lg:col-span-7">
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-slate-200/70 p-4 shadow-inner sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  Live Preview Template: {activeTemplate.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Semua perubahan langsung diterapkan ke Preview, PDF, & Word
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setUseSampleData((v) => !v)}
                  className="cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50"
                >
                  {useSampleData ? 'Pakai Data Form' : 'Pakai Data Contoh'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowFullA4((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50"
                >
                  {showFullA4 ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" />
                      Fokus
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" />
                      A4 Penuh
                    </>
                  )}
                </button>
              </div>
            </div>

            <ReceiptPreview
              data={previewData}
              template={activeTemplate}
              showFullA4={showFullA4}
            />

            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => onDownloadPdf(previewData)}
                disabled={busyAction !== null}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-60"
              >
                <FileDown className="h-3.5 w-3.5" />
                Uji Unduh PDF
              </button>
              <button
                type="button"
                onClick={() => onDownloadDocx(previewData)}
                disabled={busyAction !== null}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-800 disabled:opacity-60"
              >
                <FileText className="h-3.5 w-3.5" />
                Uji Unduh Word
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
