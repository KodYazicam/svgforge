import { borderAttr, cardTheme, describeValue, escapeXml, fontStack, numericValue, requiredList, textValue, type BaseCardOptions, wrap } from "../escape.js";

export interface DonutItem {
  label: string;
  value: number;
}

export interface DonutOptions extends BaseCardOptions {
  title?: string;
  items: DonutItem[];
  center?: string;
  unit?: string;
}

export function donut(options: DonutOptions): string {
  const theme = cardTheme(options);
  const width = options.width ?? 460;
  const radius = options.radius ?? 16;
  const mono = fontStack(options.font, "mono");
  const sans = fontStack(options.font, "sans");
  const unit = textValue(options.unit, "donut unit");
  const items = requiredList<DonutItem>(options.items, "donut items").map((item) => {
    const label = textValue(item?.label, "donut item label");
    const value = numericValue(item?.value);
    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`donut item "${label}" needs a finite non-negative value, got: ${describeValue(item?.value)}`);
    }
    return { label, value };
  });
  // Normalize by the largest value before summing: the plain sum overflows to
  // Infinity for large finite values, and every fraction would collapse to 0.
  const largest = items.reduce((max, item) => Math.max(max, item.value), 0);
  if (items.length === 0 || largest === 0) {
    throw new Error("donut needs at least one item with a positive value (--item Label=Value)");
  }
  const total = items.reduce((sum, item) => sum + item.value / largest, 0);
  const fractionOf = (value: number): number => value / largest / total;
  const palette = [theme.accent, theme.accent2, theme.text, theme.muted, theme.line];
  const cx = 86;
  const cy = 118;
  const r = 54;
  const stroke = 18;
  const circumference = 2 * Math.PI * r;
  const legendX = 172;
  const legendWidth = width - legendX - 28;
  const legendRows = items
    .map((item, i) => {
      const y = 86 + i * 30;
      const pct = Math.round(fractionOf(item.value) * 100);
      const value = `${item.value}${unit}`;
      return `
  <rect x="${legendX}" y="${y - 10}" width="10" height="10" rx="2" fill="${palette[i % palette.length]}"/>
  <text x="${legendX + 20}" y="${y}" fill="${theme.muted}" font-family="${sans}" font-size="13">${escapeXml(item.label)}</text>
  <text x="${legendX + legendWidth}" y="${y}" text-anchor="end" fill="${theme.text}" font-family="${mono}" font-size="13" font-weight="700">${escapeXml(value)} · ${pct}%</text>`;
    })
    .join("");
  let offset = 0;
  const segments = items
    .map((item, i) => {
      const fraction = fractionOf(item.value);
      const dash = Math.max(0, circumference * fraction - 2);
      const segment = `  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${palette[i % palette.length]}" stroke-width="${stroke}" stroke-dasharray="${dash.toFixed(2)} ${circumference.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"/>`;
      offset += circumference * fraction;
      return segment;
    })
    .join("\n");
  const height = options.height ?? Math.max(190, 64 + items.length * 30 + 28);
  const centerText = options.center
    ? `\n  <text x="${cx}" y="${cy + 6}" text-anchor="middle" fill="${theme.text}" font-family="${mono}" font-size="18" font-weight="700">${escapeXml(options.center)}</text>`
    : "";
  const inner = `
  <rect width="${width}" height="${height}" rx="${radius}" fill="${theme.bg}" stroke="${theme.line}"${borderAttr(options)}/>
  <g transform="rotate(-90 ${cx} ${cy})">
${segments}
  </g>${centerText}
  <text x="28" y="36" fill="${theme.text}" font-family="${sans}" font-size="18" font-weight="700">${escapeXml(options.title ?? "Donut")}</text>
${legendRows}
`;
  return wrap(options.title ?? "donut", inner, width, height, options);
}
