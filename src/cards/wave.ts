import { cardTheme, escapeXml, fontStack, requiredText, svgId, type BaseCardOptions, wrap } from "../escape.js";

export interface WaveOptions extends BaseCardOptions {
  title: string;
  subtitle?: string;
  animate?: boolean;
}

function wavePath(width: number, height: number, y: number, amp: number, len: number, phase: number): string {
  const points: string[] = [];
  const start = -len * 2;
  const end = width + len * 2;
  // Bound the sample count so a huge width cannot exhaust memory; the step
  // only grows once the span would need more than 5000 points.
  const step = Math.max(15, (end - start) / 5000);
  // The index bound keeps the loop finite even when width is not.
  for (let x = start, i = 0; i <= 5000 && x <= end; x += step, i += 1) {
    // Reduce modulo len before scaling: 2 * PI * x overflows for huge x,
    // and sin(Infinity) is NaN.
    const t = (((x + phase) % len) + len) % len;
    const yy = y + amp * Math.sin((2 * Math.PI * t) / len);
    points.push(`${points.length === 0 ? "M" : "L"}${x.toFixed(1)},${yy.toFixed(1)}`);
  }
  return `${points.join("")}L${end.toFixed(1)},${height}L${start.toFixed(1)},${height}Z`;
}

export function wave(options: WaveOptions): string {
  const theme = cardTheme(options);
  const width = options.width ?? 880;
  const height = options.height ?? 200;
  const radius = options.radius ?? 16;
  const sans = fontStack(options.font, "sans");
  const title = requiredText(options.title, "wave title");
  const gid = svgId(`${title}|${theme.name}`, "wave");
  const clip = svgId(`${title}|${theme.name}`, "clip");
  const bg = options.flat
    ? `<rect width="${width}" height="${height}" rx="${radius}" fill="${theme.bg}"/>`
    : `  <defs>
    <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${theme.bg}"/>
      <stop offset="100%" stop-color="${theme.bg2}"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" rx="${radius}" fill="url(#${gid})"/>`;
  const y1 = Math.round(height * 0.62);
  const y2 = Math.round(height * 0.72);
  const y3 = Math.round(height * 0.82);
  const p1 = wavePath(width, height, y1, 10, 240, 0);
  const p2 = wavePath(width, height, y2, 13, 300, 90);
  const p3 = wavePath(width, height, y3, 9, 360, 180);
  // SMIL animations target their parent element, so each animation must be a
  // child of the wave path it moves; as siblings they all animated the group.
  const waveLayer = (d: string, fill: string, opacity: number, len: number, dur: number): string => {
    if (!options.animate) return `    <path d="${d}" fill="${fill}" fill-opacity="${opacity}"/>`;
    return `    <path d="${d}" fill="${fill}" fill-opacity="${opacity}">
      <animateTransform attributeName="transform" type="translate" values="0 0; ${len} 0; 0 0" dur="${dur}s" repeatCount="indefinite"/>
    </path>`;
  };
  const titleY = Math.round(height * 0.34);
  const inner = `
  <defs>
    <clipPath id="${clip}"><rect width="${width}" height="${height}" rx="${radius}"/></clipPath>
  </defs>
${bg}
  <g clip-path="url(#${clip})">
${waveLayer(p1, theme.accent2, 0.28, 240, 9)}
${waveLayer(p2, theme.accent, 0.42, -300, 7)}
${waveLayer(p3, theme.line, 0.55, 360, 11)}
  </g>
  <text x="${width / 2}" y="${titleY}" text-anchor="middle" fill="${theme.text}" font-family="${sans}" font-size="42" font-weight="700">${escapeXml(title)}</text>
${options.subtitle ? `  <text x="${width / 2}" y="${titleY + 36}" text-anchor="middle" fill="${theme.muted}" font-family="${sans}" font-size="16">${escapeXml(options.subtitle)}</text>` : ""}
`;
  return wrap(title, inner, width, height, options);
}
