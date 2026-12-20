import { borderAttr, cardTheme, escapeXml, extent, fontStack, requiredList, round1, svgId, textValue, type BaseCardOptions, wrap } from "../escape.js";

export interface SparklineOptions extends BaseCardOptions {
  title?: string;
  values: number[];
  unit?: string;
  smooth?: boolean;
  area?: boolean;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function sparkline(options: SparklineOptions): string {
  const theme = cardTheme(options);
  const width = options.width ?? 560;
  const radius = options.radius ?? 16;
  const mono = fontStack(options.font, "mono");
  const sans = fontStack(options.font, "sans");
  const raw = requiredList<number>(options.values, "sparkline values").map((v) => (Number.isFinite(v) ? v : 0));
  const title = options.title == null ? undefined : textValue(options.title, "sparkline title");
  if (raw.length < 2) {
    throw new Error("sparkline needs at least two numbers (--values 3,5,2,8)");
  }
  const height = options.height ?? 190;
  const padX = 28;
  const plotX = padX + 44;
  const plotW = width - plotX - 28;
  const plotY = 76;
  const plotH = 84;
  let { min, max } = extent(raw);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const span = max - min;
  // The ±1 equal-range pad above is lost at huge magnitudes and mixed signs
  // overflow span to Infinity; normalize on scaled values in those cases.
  const scale = Math.max(Math.abs(min), Math.abs(max), 1);
  const scaledSpan = max / scale - min / scale;
  const normalize = (value: number): number => {
    if (Number.isFinite(span) && span > 0) return clamp01((value - min) / span);
    return scaledSpan === 0 ? 0.5 : clamp01((value / scale - min / scale) / scaledSpan);
  };
  const points = raw.map((value, i) => {
    // Multiply the fraction first: plotW * i overflows for huge widths.
    const x = plotX + plotW * (i / (raw.length - 1));
    const y = plotY + plotH - plotH * normalize(value);
    return { x, y, value };
  });
  const gid = svgId(`${title ?? "spark"}|${theme.name}`, "spark");
  let line: string;
  if (options.smooth) {
    let path = `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
    for (let i = 1; i < points.length; i += 1) {
      const prev = points[i - 1];
      const current = points[i];
      // Huge widths overflow x1 + x2 to Infinity; halving each term is exact
      // enough and stays finite (the sum itself is kept for normal widths).
      const sum = prev.x + current.x;
      const midX = Number.isFinite(sum) ? sum / 2 : prev.x / 2 + current.x / 2;
      path += ` Q${midX.toFixed(1)},${prev.y.toFixed(1)} ${current.x.toFixed(1)},${current.y.toFixed(1)}`;
    }
    line = path;
  } else {
    line = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  }
  const areaPath = `${line} L${points[points.length - 1].x.toFixed(1)},${(plotY + plotH).toFixed(1)} L${points[0].x.toFixed(1)},${(plotY + plotH).toFixed(1)} Z`;
  const dots = points
    .map((p) => `  <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3" fill="${theme.accent}"/>`)
    .join("\n");
  const last = points[points.length - 1];
  const unit = textValue(options.unit, "sparkline unit");
  const minLabel = `${round1(min)}${unit}`;
  const maxLabel = `${round1(max)}${unit}`;
  const inner = `
  <defs>
    <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.accent}" stop-opacity="0.30"/>
      <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0.02"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" rx="${radius}" fill="${theme.bg}" stroke="${theme.line}"${borderAttr(options)}/>
  <text x="28" y="38" fill="${theme.text}" font-family="${sans}" font-size="18" font-weight="700">${escapeXml(title ?? "Sparkline")}</text>
  <text x="28" y="${plotY + 12}" fill="${theme.muted}" font-family="${mono}" font-size="12">${escapeXml(maxLabel)}</text>
  <text x="28" y="${plotY + plotH}" fill="${theme.muted}" font-family="${mono}" font-size="12">${escapeXml(minLabel)}</text>
  <path d="${areaPath}" fill="url(#${gid})" stroke="none" opacity="${options.area === false ? 0 : 1}"/>
  <path d="${line}" fill="none" stroke="${theme.accent}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
${dots}
  <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="5.5" fill="${theme.accent2}"/>
  <text x="${width - 28}" y="${height - 22}" text-anchor="end" fill="${theme.text}" font-family="${mono}" font-size="14" font-weight="700">${escapeXml(`${raw[raw.length - 1]}${unit}`)}</text>
`;
  return wrap(title ?? "sparkline", inner, width, height, options);
}
