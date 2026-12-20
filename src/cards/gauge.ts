import { borderAttr, cardTheme, describeValue, escapeXml, fontStack, numericValue, round1, textValue, type BaseCardOptions, wrap } from "../escape.js";

export interface GaugeOptions extends BaseCardOptions {
  title?: string;
  value: number | string;
  min?: number;
  max?: number;
  unit?: string;
}

function polar(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

/** Where `value` sits between `low` and `high`, clamped to 0–1. */
function fractionOf(value: number, low: number, high: number): number {
  const span = high - low;
  // The plain difference overflows to Infinity when the bounds span most of
  // the double range, and Infinity / Infinity is NaN. Halving is exact, so
  // fall back to half-scaled terms only when the span is not finite.
  const fraction = Number.isFinite(span)
    ? (value - low) / span
    : (value / 2 - low / 2) / (high / 2 - low / 2);
  return Math.max(0, Math.min(1, fraction));
}

export function gauge(options: GaugeOptions): string {
  const theme = cardTheme(options);
  const width = options.width ?? 420;
  const radius = options.radius ?? 16;
  const mono = fontStack(options.font, "mono");
  const sans = fontStack(options.font, "sans");
  const low = options.min === undefined ? 0 : numericValue(options.min);
  const high = options.max === undefined ? 100 : numericValue(options.max);
  if (!Number.isFinite(low) || !Number.isFinite(high)) {
    throw new Error("gauge --min and --hi must be numbers");
  }
  // Equal bounds make the range zero-wide: the fraction is 0 / 0 (NaN) and the
  // SVG ships stroke-dasharray="NaN ..." while the CLI still exits 0. Reject it
  // so callers that derive the bounds from data cannot silently emit invalid SVG.
  if (high === low) {
    throw new Error(`gauge --min and --max must differ (both are ${low})`);
  }
  const raw = typeof options.value === "string" ? Number(options.value.trim().replace(/%$/, "")) : numericValue(options.value);
  if (!Number.isFinite(raw)) {
    throw new Error(`gauge value must be a number, got: ${describeValue(options.value)}`);
  }
  const fraction = fractionOf(raw, low, high);
  const height = options.height ?? 220;
  const cx = width / 2;
  const cy = 160;
  const r = 104;
  const stroke = 18;
  const start = polar(cx, cy, r, 180);
  const end = polar(cx, cy, r, 0);
  const arcLen = Math.PI * r;
  const valueLen = arcLen * fraction;
  const unit = textValue(options.unit, "gauge unit");
  const valueText = `${round1(raw)}${unit}`;
  const fontSize = valueText.length > 7 ? 30 : 38;
  const inner = `
  <rect width="${width}" height="${height}" rx="${radius}" fill="${theme.bg}" stroke="${theme.line}"${borderAttr(options)}/>
  <text x="28" y="38" fill="${theme.text}" font-family="${sans}" font-size="18" font-weight="700">${escapeXml(options.title ?? "Gauge")}</text>
  <path d="M${start.x},${start.y} A${r},${r} 0 0 1 ${end.x},${end.y}" fill="none" stroke="${theme.bg2}" stroke-width="${stroke}" stroke-linecap="round"/>
  <path d="M${start.x},${start.y} A${r},${r} 0 0 1 ${end.x},${end.y}" fill="none" stroke="${theme.accent}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${valueLen.toFixed(1)} ${arcLen.toFixed(1)}"/>
  <text x="${cx}" y="${cy - 8}" text-anchor="middle" fill="${theme.text}" font-family="${mono}" font-size="${fontSize}" font-weight="700">${escapeXml(valueText)}</text>
  <text x="${cx - r}" y="${cy + 30}" fill="${theme.muted}" font-family="${mono}" font-size="12">${escapeXml(String(low))}</text>
  <text x="${cx + r}" y="${cy + 30}" text-anchor="end" fill="${theme.muted}" font-family="${mono}" font-size="12">${escapeXml(String(high))}</text>
`;
  return wrap(options.title ?? "gauge", inner, width, height, options);
}
