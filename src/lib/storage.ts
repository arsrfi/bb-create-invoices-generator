import {
  BusTypeItem,
  DEFAULT_BUS_TYPES,
  ReceiptTemplate,
  createDefaultReceiptTemplate,
} from '../types';

export const STORAGE_KEY_BUS_TYPES = 'kuitansi_bigbird_bus_types_v1';
export const STORAGE_KEY_TEMPLATES = 'kuitansi_bigbird_templates_v1';
export const STORAGE_KEY_ACTIVE_TEMPLATE_ID = 'kuitansi_bigbird_active_template_v1';

export function loadBusTypes(): BusTypeItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BUS_TYPES);
    if (!raw) return DEFAULT_BUS_TYPES.map((item) => ({ ...item }));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return DEFAULT_BUS_TYPES.map((item) => ({ ...item }));
    }
    return parsed
      .filter((x) => x && typeof x.name === 'string' && x.name.trim().length > 0)
      .map((x, idx) => ({
        id: typeof x.id === 'string' && x.id ? x.id : `bus-${Date.now()}-${idx}`,
        name: x.name.trim(),
      }));
  } catch {
    return DEFAULT_BUS_TYPES.map((item) => ({ ...item }));
  }
}

export function saveBusTypes(items: BusTypeItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_BUS_TYPES, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export function normalizeTemplate(partial: Partial<ReceiptTemplate>): ReceiptTemplate {
  const base = createDefaultReceiptTemplate(
    partial.id || `tpl-${Date.now()}`,
    partial.name || 'Template Kustom'
  );
  return {
    ...base,
    ...partial,
    textHeader: {
      ...base.textHeader,
      ...(partial.textHeader || {}),
    },
    textFooter: {
      ...base.textFooter,
      ...(partial.textFooter || {}),
    },
    signature: {
      ...base.signature,
      ...(partial.signature || {}),
    },
    rows:
      Array.isArray(partial.rows) && partial.rows.length > 0
        ? partial.rows.map((r, idx) => ({
            id: r.id || `row-${idx}`,
            key: r.key || 'custom',
            label: typeof r.label === 'string' ? r.label : '',
            visible: typeof r.visible === 'boolean' ? r.visible : true,
            defaultValue: typeof r.defaultValue === 'string' ? r.defaultValue : undefined,
          }))
        : base.rows,
  };
}

export function loadTemplates(): ReceiptTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TEMPLATES);
    if (!raw) {
      return [createDefaultReceiptTemplate()];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createDefaultReceiptTemplate()];
    }
    return parsed.map((tpl) => normalizeTemplate(tpl));
  } catch {
    return [createDefaultReceiptTemplate()];
  }
}

export function saveTemplates(templates: ReceiptTemplate[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY_TEMPLATES, JSON.stringify(templates));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveTemplateId(templates: ReceiptTemplate[]): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_ACTIVE_TEMPLATE_ID);
    if (saved && templates.some((t) => t.id === saved)) {
      return saved;
    }
  } catch {
    // ignore
  }
  return templates[0]?.id || 'default-bigbird';
}

export function saveActiveTemplateId(id: string): void {
  try {
    localStorage.setItem(STORAGE_KEY_ACTIVE_TEMPLATE_ID, id);
  } catch {
    // ignore
  }
}

/**
 * Compresses an uploaded image file to a reasonably sized JPEG DataURL
 * so it stays sharp in PDF/Word while fitting comfortably in browser localStorage.
 */
export async function compressBannerImage(
  file: File,
  maxWidth = 1400,
  quality = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
