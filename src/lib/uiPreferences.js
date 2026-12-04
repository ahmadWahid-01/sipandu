const UI_FONT_SIZES = ['20', '22', '24'];
const LEGACY_UI_FONT_SIZES = { 15: '20', 17: '22', 19: '24' };

export function normalizeUiFontSize(value) {
  const fontSize = String(value || '');
  if (UI_FONT_SIZES.includes(fontSize)) return fontSize;
  return LEGACY_UI_FONT_SIZES[fontSize] || '22';
}
