export interface FontOption {
  id: string;
  label: string;
}

// firefox no expone la lista de fuentes: se comprueban estas candidatas
const COMMON = [
  'Gilroy', 'Inter', 'Geist', 'Space Grotesk', 'Manrope', 'Outfit', 'DM Sans', 'Lexend', 'Atkinson Hyperlegible',
  'Roboto', 'Open Sans', 'Lato', 'Montserrat', 'Poppins', 'Nunito', 'Raleway', 'Work Sans', 'Fira Sans',
  'IBM Plex Sans', 'Source Sans 3', 'Noto Sans', 'PT Sans', 'Ubuntu', 'Cantarell', 'DejaVu Sans', 'Liberation Sans',
  'SF Pro Display', 'SF Pro Text', 'Segoe UI', 'Arial', 'Helvetica', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Georgia',
];

let ctx: CanvasRenderingContext2D | null = null;
const SAMPLE = 'mmmmmmmmmmlli10OQ@#WwÑñ';

export function isFontAvailable(name: string): boolean {
  if (!name) return false;
  ctx ??= document.createElement('canvas').getContext('2d');
  if (!ctx) return true;
  const fam = `"${name.replace(/["\\]/g, '')}"`;
  for (const generic of ['monospace', 'serif', 'sans-serif']) {
    ctx.font = `72px ${generic}`;
    const base = ctx.measureText(SAMPLE).width;
    ctx.font = `72px ${fam}, ${generic}`;
    if (ctx.measureText(SAMPLE).width !== base) return true;
  }
  return false;
}

export async function listFonts(): Promise<FontOption[]> {
  const api = chrome.fontSettings;
  if (api?.getFontList) {
    try {
      const list = await api.getFontList();
      return list.map((f) => ({ id: f.fontId, label: f.displayName }));
    } catch {
      /* se usa la lista de candidatas */
    }
  }
  return COMMON.filter(isFontAvailable).map((f) => ({ id: f, label: f }));
}
