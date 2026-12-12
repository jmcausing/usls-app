// Demo avatars.
// Adults: free-to-use portraits from Unsplash (Unsplash License), shown for the fictional staff and parents.
const PHOTOS: Record<string, string> = {
};

const BG = ['#e3ebfc', '#ece6fb', '#fce8de', '#ddf2e6', '#fcf0d2', '#fbe1e6'];
const FG = ['#1b3a8f', '#5a3fb0', '#a4471c', '#1c7a44', '#8a5a00', '#a32545'];

function hash(s: string) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }
const tidy = (name: string) => (name.includes(',') ? name.split(',').reverse().join(' ') : name).trim();

/** "Chua, Sofia" or "Sofia Chua" → "SG" on a soft colour. */
export function initialsUri(name: string): string {
  const clean = tidy(name);
  const parts = clean.replace(/^(Teacher|Sir|Ma'am|Lola|Tita|Kuya|Prof\.|Dr\.)\s+/i, '').split(/\s+/);
  const ini = ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1]![0] : '')).toUpperCase();
  const i = hash(clean) % BG.length;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${BG[i]}"/><text x="32" y="33" dy=".35em" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="24" font-weight="700" fill="${FG[i]}">${ini}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export function avatarUri(name: string, size = 64): string {
  const id = PHOTOS[tidy(name)];
  if (!id) return initialsUri(name);
  const px = Math.min(320, Math.max(96, size * 2));
  return `https://images.unsplash.com/${id}?w=${px}&h=${px}&fit=crop&crop=faces&q=70&auto=format`;
}
