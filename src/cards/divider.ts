import { cardTheme, escapeXml, fontStack, textValue, type BaseCardOptions, wrap } from "../escape.js";

export interface DividerOptions extends BaseCardOptions {
  label?: string;
}

export function divider(options: DividerOptions): string {
  const theme = cardTheme(options);
  const width = options.width ?? 880;
  const height = options.height ?? 40;
  const sans = fontStack(options.font, "sans");
  const y = Math.round(height / 2);
  const labelText = options.label ? textValue(options.label, "divider label") : "";
  let inner: string;
  if (labelText) {
    const label = escapeXml(labelText);
    const half = Math.ceil(labelText.length * 4.2 + 18);
    const gap = 14;
    // A long label can outgrow the card; a negative width is invalid SVG.
    const side = Math.max(0, width / 2 - half - gap);
    inner = `
  <rect x="0" y="${y - 1}" width="${side}" height="2" fill="${theme.line}"/>
  <rect x="${width / 2 + half + gap}" y="${y - 1}" width="${side}" height="2" fill="${theme.line}"/>
  <rect x="${width / 2 - half}" y="${y - 11}" width="${half * 2}" height="22" rx="11" fill="${theme.bg2}" stroke="${theme.line}"/>
  <text x="${width / 2}" y="${y + 4}" text-anchor="middle" fill="${theme.muted}" font-family="${sans}" font-size="12" letter-spacing="1.5">${label}</text>
`;
  } else {
    // A card narrower than the accent bar would give the side bars a negative width.
    const accent = Math.min(80, width);
    const side = Math.max(0, (width - accent) / 2);
    inner = `
  <rect x="0" y="${y - 1}" width="${side}" height="2" fill="${theme.line}"/>
  <rect x="${side}" y="${y - 1}" width="${accent}" height="2" fill="${theme.accent}"/>
  <rect x="${side + accent}" y="${y - 1}" width="${side}" height="2" fill="${theme.line}"/>
`;
  }
  return wrap(labelText || "divider", inner, width, height, options);
}
