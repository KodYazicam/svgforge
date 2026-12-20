import { borderAttr, cardTheme, escapeXml, fontStack, textValue, type BaseCardOptions, wrap } from "../escape.js";

export interface FigureOptions extends BaseCardOptions {
  url: string;
  caption?: string;
  alt?: string;
  fit?: "cover" | "contain";
}

export function assertHttpsUrl(url: string): string {
  const text = textValue(url, "figure url");
  let parsed: URL;
  try {
    parsed = new URL(text);
  } catch {
    throw new Error(`figure only accepts https urls, got: ${text}`);
  }
  if (parsed.protocol !== "https:" || parsed.username !== "" || parsed.password !== "") {
    throw new Error(`figure only accepts https urls without credentials, got: ${text}`);
  }
  return text;
}

export function figure(options: FigureOptions): string {
  const theme = cardTheme(options);
  const width = options.width ?? 640;
  const height = options.height ?? 260;
  const radius = options.radius ?? 16;
  const sans = fontStack(options.font, "sans");
  const fit = options.fit === "contain" ? "xMidYMid meet" : "xMidYMid slice";
  const captionY = options.caption ? height - 18 : 0;
  // A short card with a caption leaves no room for the image; a negative
  // height makes the image and its clip path invalid SVG, so keep 1px.
  const imageHeight = Math.max(1, (options.caption ? height - 52 : height) - 24);
  // A card narrower than the 12px padding would give the image a negative width.
  const imageWidth = Math.max(1, width - 24);
  const clipId = `fig-${width}x${height}x${imageHeight}`;
  const inner = `
  <desc>External image — may not render in GitHub README</desc>
  <defs>
    <clipPath id="${clipId}">
      <rect x="12" y="12" width="${imageWidth}" height="${imageHeight}" rx="${Math.max(0, radius - 8)}"/>
    </clipPath>
  </defs>
  <rect width="${width}" height="${height}" rx="${radius}" fill="${theme.bg}" stroke="${theme.line}"${borderAttr(options)}/>
  <image href="${escapeXml(assertHttpsUrl(options.url))}" x="12" y="12" width="${imageWidth}" height="${imageHeight}" preserveAspectRatio="${fit}" clip-path="url(#${clipId})"/>
${options.caption ? `  <text x="${width / 2}" y="${captionY}" text-anchor="middle" fill="${theme.muted}" font-family="${sans}" font-size="13">${escapeXml(options.caption)}</text>` : ""}
`;
  return wrap(options.alt ?? options.caption ?? "figure", inner, width, height, options);
}
