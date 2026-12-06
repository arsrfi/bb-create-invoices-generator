import { TextFooterConfig, TextHeaderConfig } from '../types';

/**
 * Renders a high-DPI JPEG DataURL for a Custom Text Header Banner
 * matching 209.5mm x 29.59mm aspect ratio (~1676 x 237 px at ~203 DPI).
 */
export function renderTextHeaderToJpeg(cfg: TextHeaderConfig): string {
  const width = 1676;
  const height = 237;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background
  ctx.fillStyle = cfg.bgColor || '#065F46';
  ctx.fillRect(0, 0, width, height);

  // Left accent stripe
  ctx.fillStyle = cfg.accentColor || '#10B981';
  ctx.fillRect(0, 0, 22, height);

  // Bottom thin accent bar
  ctx.fillStyle = cfg.accentColor || '#10B981';
  ctx.fillRect(0, height - 10, width, 10);

  // Company Name
  ctx.fillStyle = cfg.textColor || '#FFFFFF';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = 'bold 58px Arial, Helvetica, sans-serif';
  ctx.fillText(cfg.companyName || '', 64, cfg.subtitle ? height * 0.4 : height * 0.5, width * 0.65);

  // Subtitle
  if (cfg.subtitle) {
    ctx.globalAlpha = 0.85;
    ctx.font = 'normal 30px Arial, Helvetica, sans-serif';
    ctx.fillText(cfg.subtitle, 64, height * 0.72, width * 0.65);
    ctx.globalAlpha = 1;
  }

  // Right Badge / Title
  if (cfg.badgeTitle) {
    ctx.textAlign = 'right';
    ctx.font = 'bold 64px Arial, Helvetica, sans-serif';
    ctx.fillStyle = cfg.textColor || '#FFFFFF';
    ctx.fillText(cfg.badgeTitle, width - 56, height * 0.5, width * 0.32);
  }

  return canvas.toDataURL('image/jpeg', 0.94);
}

/**
 * Renders a high-DPI JPEG DataURL for a Custom Text Footer Banner
 * matching 210mm x 28.83mm aspect ratio (~1680 x 231 px at ~203 DPI).
 */
export function renderTextFooterToJpeg(cfg: TextFooterConfig): string {
  const width = 1680;
  const height = 231;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background
  ctx.fillStyle = cfg.bgColor || '#F8FAFC';
  ctx.fillRect(0, 0, width, height);

  // Top accent border
  ctx.fillStyle = cfg.accentColor || '#065F46';
  ctx.fillRect(0, 0, width, 10);

  // Text lines centered
  ctx.fillStyle = cfg.textColor || '#1E293B';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lines: Array<{ text: string; font: string; alpha: number }> = [];
  if (cfg.companyName.trim()) {
    lines.push({
      text: cfg.companyName.trim(),
      font: 'bold 34px Arial, Helvetica, sans-serif',
      alpha: 1,
    });
  }
  if (cfg.addressLine1.trim()) {
    lines.push({
      text: cfg.addressLine1.trim(),
      font: 'normal 26px Arial, Helvetica, sans-serif',
      alpha: 0.9,
    });
  }
  if (cfg.addressLine2.trim()) {
    lines.push({
      text: cfg.addressLine2.trim(),
      font: 'normal 26px Arial, Helvetica, sans-serif',
      alpha: 0.9,
    });
  }
  if (cfg.contactInfo.trim()) {
    lines.push({
      text: cfg.contactInfo.trim(),
      font: 'bold 24px Arial, Helvetica, sans-serif',
      alpha: 0.85,
    });
  }

  const lineGap = 42;
  const totalH = (lines.length - 1) * lineGap;
  const startY = (height + 10) / 2 - totalH / 2;

  lines.forEach((line, idx) => {
    ctx.globalAlpha = line.alpha;
    ctx.font = line.font;
    ctx.fillText(line.text, width / 2, startY + idx * lineGap, width - 100);
  });
  ctx.globalAlpha = 1;

  return canvas.toDataURL('image/jpeg', 0.94);
}
