const UI_FONT_SIZES = ['15', '17', '19', '21', '23'];
const LEGACY_UI_FONT_SIZES = { 13: '15', 14: '15', 16: '15', 20: '17', 22: '17', 24: '23' };

export function normalizeUiFontSize(value) {
  const fontSize = String(value || '');
  if (UI_FONT_SIZES.includes(fontSize)) return fontSize;
  return LEGACY_UI_FONT_SIZES[fontSize] || '17';
}
