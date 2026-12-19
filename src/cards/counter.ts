import { borderAttr, cardTheme, escapeXml, fontStack, textValue, type BaseCardOptions, wrap } from "../escape.js";

export interface CounterOptions extends BaseCardOptions {
  title?: string;
  value: string | number;
  prefix?: string;
  suffix?: string;
}

export function counter(options: CounterOptions): string {
  const theme = cardTheme(options);
  const width = options.width ?? 480;
  const radius = options.radius ?? 16;
  const mono = fontStack(options.font, "mono");
  const sans = fontStack(options.font, "sans");
  // value doubles as display text, but a computed count can arrive as a
  // non-finite number and would silently render "NaN"/"Infinity" into the SVG.
  if (typeof options.value === "number" && !Number.isFinite(options.value)) {
    throw new Error(`counter value must be a finite number, got: ${String(options.value)}`);
  }
  const text = `${textValue(options.prefix, "counter prefix")}${textValue(options.value, "counter value")}${textValue(options.suffix, "counter suffix")}`;
  const fontSize = text.length > 14 ? 34 : text.length > 9 ? 42 : 54;
  const height = options.height ?? 132;
  const inner = `
  <rect width="${width}" height="${height}" rx="${radius}" fill="${theme.bg}" stroke="${theme.line}"${borderAttr(options)}/>
  <rect x="0" y="0" width="8" height="${height}" rx="4" fill="${theme.accent}"/>
  <text x="28" y="38" fill="${theme.muted}" font-family="${sans}" font-size="14">${escapeXml(options.title ?? "Counter")}</text>
  <text x="28" y="98" fill="${theme.text}" font-family="${mono}" font-size="${fontSize}" font-weight="700">${escapeXml(text)}</text>
`;
  return wrap(options.title ?? "counter", inner, width, height, options);
}
