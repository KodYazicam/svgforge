import { existsSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, posix, relative, resolve, sep } from "node:path";
import { banner, type BannerOptions } from "./cards/banner.js";
import { stats, type StatsOptions } from "./cards/stats.js";
import { skills, type SkillsOptions } from "./cards/skills.js";
import { terminal, type TerminalOptions } from "./cards/terminal.js";
import { badge, type BadgeOptions } from "./cards/badge.js";
import { divider, type DividerOptions } from "./cards/divider.js";
import { progress, type ProgressOptions } from "./cards/progress.js";
import { donut, type DonutOptions } from "./cards/donut.js";
import { chart, type ChartOptions } from "./cards/chart.js";
import { links, type LinksOptions } from "./cards/links.js";
import { quote, type QuoteOptions } from "./cards/quote.js";
import { code, type CodeOptions } from "./cards/code.js";
import { project, type ProjectOptions } from "./cards/project.js";
import { wave, type WaveOptions } from "./cards/wave.js";
import { timeline, type TimelineOptions } from "./cards/timeline.js";
import { contributions, type ContributionsOptions } from "./cards/contrib.js";
import { counter, type CounterOptions } from "./cards/counter.js";
import { sparkline, type SparklineOptions } from "./cards/sparkline.js";
import { gauge, type GaugeOptions } from "./cards/gauge.js";
import { radar, type RadarOptions } from "./cards/radar.js";
import { columns, type ColumnsOptions } from "./cards/columns.js";
import { rating, type RatingOptions } from "./cards/rating.js";
import { figure, type FigureOptions } from "./cards/figure.js";
import { mark, type MarkOptions } from "./cards/mark.js";
import { profile, type ProfileOptions } from "./cards/profile.js";
import { steps, type StepsOptions } from "./cards/steps.js";
import { pills, type PillsOptions } from "./cards/pills.js";
import { callout, type CalloutOptions } from "./cards/callout.js";
import { compare, type CompareOptions } from "./cards/compare.js";
import { social, type SocialOptions } from "./cards/social.js";
import { checklist, type ChecklistOptions } from "./cards/checklist.js";
import { cover, type CoverOptions } from "./cards/cover.js";

export type Card =
  | ({ type: "banner"; out?: string } & BannerOptions)
  | ({ type: "stats"; out?: string } & StatsOptions)
  | ({ type: "skills"; out?: string } & SkillsOptions)
  | ({ type: "terminal"; out?: string } & TerminalOptions)
  | ({ type: "badge"; out?: string } & BadgeOptions)
  | ({ type: "divider"; out?: string } & DividerOptions)
  | ({ type: "progress"; out?: string } & ProgressOptions)
  | ({ type: "donut"; out?: string } & DonutOptions)
  | ({ type: "chart"; out?: string } & ChartOptions)
  | ({ type: "links"; out?: string } & LinksOptions)
  | ({ type: "quote"; out?: string } & QuoteOptions)
  | ({ type: "code"; out?: string } & CodeOptions)
  | ({ type: "project"; out?: string } & ProjectOptions)
  | ({ type: "wave"; out?: string } & WaveOptions)
  | ({ type: "timeline"; out?: string } & TimelineOptions)
  | ({ type: "contributions"; out?: string } & ContributionsOptions)
  | ({ type: "counter"; out?: string } & CounterOptions)
  | ({ type: "sparkline"; out?: string } & SparklineOptions)
  | ({ type: "gauge"; out?: string } & GaugeOptions)
  | ({ type: "radar"; out?: string } & RadarOptions)
  | ({ type: "columns"; out?: string } & ColumnsOptions)
  | ({ type: "rating"; out?: string } & RatingOptions)
  | ({ type: "figure"; out?: string } & FigureOptions)
  | ({ type: "mark"; out?: string } & MarkOptions)
  | ({ type: "profile"; out?: string } & ProfileOptions)
  | ({ type: "steps"; out?: string } & StepsOptions)
  | ({ type: "pills"; out?: string } & PillsOptions)
  | ({ type: "callout"; out?: string } & CalloutOptions)
  | ({ type: "compare"; out?: string } & CompareOptions)
  | ({ type: "social"; out?: string } & SocialOptions)
  | ({ type: "checklist"; out?: string } & ChecklistOptions)
  | ({ type: "cover"; out?: string } & CoverOptions);

export const CARD_TYPES = [
  "banner",
  "stats",
  "skills",
  "terminal",
  "badge",
  "divider",
  "progress",
  "donut",
  "chart",
  "links",
  "quote",
  "code",
  "project",
  "wave",
  "timeline",
  "contributions",
  "counter",
  "sparkline",
  "gauge",
  "radar",
  "columns",
  "rating",
  "figure",
  "mark",
  "profile",
  "steps",
  "pills",
  "callout",
  "compare",
  "social",
  "checklist",
  "cover",
] as const;

export interface Manifest {
  $schema?: string;
  theme?: string;
  vars?: Record<string, string | number>;
  cards: Card[];
}

const VAR_RE = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;

/**
 * Describe a manifest value for an error message without ever throwing.
 * Manifests are plain JSON, so an object with a broken `toString`/`valueOf`
 * (e.g. `{"toString": null}`) can arrive where a card type belongs; a bare
 * `String(value)` would then mask the real problem with
 * "Cannot convert object to primitive value".
 */
function describeType(value: unknown): string {
  try {
    return String(value);
  } catch {
    try {
      return JSON.stringify(value) ?? Object.prototype.toString.call(value);
    } catch {
      return Object.prototype.toString.call(value);
    }
  }
}

function substituteString(value: string, vars: Record<string, string | number>): string {
  return value.replace(VAR_RE, (whole, key: string) => (Object.hasOwn(vars, key) ? String(vars[key]) : whole));
}

/** Numeric card fields that are interpolated verbatim into SVG attributes. */
const NUMERIC_CARD_FIELDS = ["width", "height", "radius", "borderWidth", "opacity"] as const;

/**
 * Manifests are plain JSON, so a string can arrive where a number belongs and
 * break out of the attribute it is interpolated into. Coerce and bound these
 * fields before any card renders them.
 */
function sanitizeCardNumbers(card: Card): Card {
  const out: Record<string, unknown> = { ...card };
  for (const field of NUMERIC_CARD_FIELDS) {
    const raw = out[field];
    if (raw === undefined) continue;
    // Only numbers and non-empty numeric strings: Number(true) is 1, Number([5])
    // is 5 and Number(null) is 0, which would silently render a different card
    // (opacity null makes it invisible) than the schema describes.
    const value =
      typeof raw === "number"
        ? raw
        : typeof raw === "string" && raw.trim() !== ""
          ? Number(raw)
          : Number.NaN;
    const positive = field === "width" || field === "height";
    const max = field === "borderWidth" ? 16 : field === "opacity" ? 1 : undefined;
    // Values above the bound used to be dropped silently downstream
    // (borderAttr ignores > 16, wrap ignores opacity >= 1), so reject them here.
    if (!Number.isFinite(value) || value < 0 || (positive && value === 0) || (max !== undefined && value > max)) {
      const range = positive ? "a positive number" : max !== undefined ? `a number from 0 to ${max}` : "a non-negative number";
      throw new Error(
        `invalid ${field} for ${describeType(card.type)} card: ${JSON.stringify(raw)} (use ${range})`,
      );
    }
    out[field] = value;
  }
  return out as unknown as Card;
}

export function substituteVars<T>(value: T, vars: Record<string, string | number> | undefined): T {
  if (!vars || Object.keys(vars).length === 0) return value;
  if (typeof value === "string") return substituteString(value, vars) as unknown as T;
  if (Array.isArray(value)) return value.map((item) => substituteVars(item, vars)) as unknown as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      out[substituteString(key, vars)] = substituteVars(item, vars);
    }
    return out as unknown as T;
  }
  return value;
}

export function renderCard(card: Card, fallbackTheme?: string): string {
  const safe = sanitizeCardNumbers(card);
  const theme = safe.theme ?? fallbackTheme;
  try {
    switch (safe.type) {
      case "banner":
        return banner({ ...safe, theme });
      case "stats":
        return stats({ ...safe, theme });
      case "skills":
        return skills({ ...safe, theme });
      case "terminal":
        return terminal({ ...safe, theme });
      case "badge":
        return badge({ ...safe, theme });
      case "divider":
        return divider({ ...safe, theme });
      case "progress":
        return progress({ ...safe, theme });
      case "donut":
        return donut({ ...safe, theme });
      case "chart":
        return chart({ ...safe, theme });
      case "links":
        return links({ ...safe, theme });
      case "quote":
        return quote({ ...safe, theme });
      case "code":
        return code({ ...safe, theme });
      case "project":
        return project({ ...safe, theme });
      case "wave":
        return wave({ ...safe, theme });
      case "timeline":
        return timeline({ ...safe, theme });
      case "contributions":
        return contributions({ ...safe, theme });
      case "counter":
        return counter({ ...safe, theme });
      case "sparkline":
        return sparkline({ ...safe, theme });
      case "gauge":
        return gauge({ ...safe, theme });
      case "radar":
        return radar({ ...safe, theme });
      case "columns":
        return columns({ ...safe, theme });
      case "rating":
        return rating({ ...safe, theme });
      case "figure":
        return figure({ ...safe, theme });
      case "mark":
        return mark({ ...safe, theme });
      case "profile":
        return profile({ ...safe, theme });
      case "steps":
        return steps({ ...safe, theme });
      case "pills":
        return pills({ ...safe, theme });
      case "callout":
        return callout({ ...safe, theme });
      case "compare":
        return compare({ ...safe, theme });
      case "social":
        return social({ ...safe, theme });
      case "checklist":
        return checklist({ ...safe, theme });
      case "cover":
        return cover({ ...safe, theme });
      default: {
        const never: never = safe;
        throw new Error(`unknown card type: ${describeType((never as Card).type)}`);
      }
    }
  } catch (error) {
    // Manifests are untyped JSON: a wrong shape deep in one card would otherwise
    // surface as a bare TypeError with no hint about which card broke.
    if (error instanceof TypeError || error instanceof RangeError) {
      throw new Error(`invalid ${describeType(safe.type)} card options: ${error.message}`, { cause: error });
    }
    throw error;
  }
}

/** Resolve symlinks on the deepest existing ancestor and keep the missing tail. */
function realpathLoose(path: string): string {
  let current = resolve(path);
  const tail: string[] = [];
  while (!existsSync(current)) {
    const parent = dirname(current);
    if (parent === current) break;
    tail.unshift(basename(current));
    current = parent;
  }
  try {
    return join(realpathSync(current), ...tail);
  } catch {
    return resolve(path);
  }
}

/**
 * Pure-path checks shared by `prepareManifest` and `safeOutputPath` so that
 * `validate` and `render` agree on what may be written.
 *
 * A POSIX absolute check misses Windows drive-relative (`C:icon.svg`) and
 * UNC/rooted (`\\server\share`, `\icon.svg`) paths, which resolve outside the
 * output directory on Windows. They are rejected on every platform so a
 * manifest validated on one OS cannot escape on another.
 */
type OutputPathProblem = "absolute" | "control" | "directory" | "reserved" | "traversal";

/**
 * ASCII control characters (including NUL, CR and LF), DEL and the Unicode
 * line separators are never valid in a file name on Windows and can break
 * one-file-per-line output or inject lines into logs. They also made `render`
 * and the published schema disagree, because the schema's `.` excludes line
 * terminators while `render` accepted any string.
 */
const CONTROL_CHARS = /[\u0000-\u001F\u007F\u2028\u2029]/;

/**
 * Device names Windows reserves in every directory, with or without an
 * extension (`CON.svg` and `nested/aux` are the console too), so no file with
 * one of these stems can ever be created there.
 */
const WINDOWS_RESERVED_NAMES = new Set([
  "CON",
  "PRN",
  "AUX",
  "NUL",
  ...Array.from({ length: 9 }, (_, index) => `COM${index + 1}`),
  ...Array.from({ length: 9 }, (_, index) => `LPT${index + 1}`),
]);

/**
 * Drop trailing dots and spaces, which Windows (and default macOS volumes)
 * ignore in path components. A `/[. ]+$/` regex backtracks polynomially on a
 * long run of dots/spaces, so walk the string from the end instead: `out` is
 * library input and may be arbitrarily long.
 */
function trimTrailingDotsSpaces(component: string): string {
  let end = component.length;
  while (end > 0 && (component[end - 1] === "." || component[end - 1] === " ")) end -= 1;
  return component.slice(0, end);
}

/** `name.ext` -> `NAME`: Windows ignores a trailing dot/space and any extension. */
function isReservedComponent(component: string): boolean {
  const stem = trimTrailingDotsSpaces(component).split(".")[0];
  return WINDOWS_RESERVED_NAMES.has(stem.toUpperCase());
}

/**
 * A component that only consists of dots and trailing spaces, with at least
 * two dots, names the parent directory (POSIX `..`, and Windows strips the
 * trailing dots/spaces first). A single dot is the current directory and is
 * harmless. Names with other characters (`v1..2.svg`, `..hidden`) are safe.
 */
function isParentComponent(component: string): boolean {
  if (trimTrailingDotsSpaces(component) !== "") return false;
  let dots = 0;
  for (const char of component) {
    if (char === ".") dots += 1;
  }
  return dots >= 2;
}

function outputPathProblem(file: string): OutputPathProblem | undefined {
  if (!file) return "absolute";
  if (CONTROL_CHARS.test(file)) return "control";
  if (posix.isAbsolute(file) || /^[A-Za-z]:/.test(file) || file.startsWith("\\")) {
    return "absolute";
  }
  // Only a real parent component escapes: "v1..2.svg" or "..hidden/x.svg"
  // are ordinary names. Windows ignores trailing dots/spaces, so ".. " still
  // names the parent directory there.
  if (file.split(/[\\/]+/).some(isParentComponent)) return "traversal";
  // "." and "./" resolve to the output directory itself, which is not a file.
  if (!posix.relative("/__svgforge_out__", posix.resolve("/__svgforge_out__", file))) return "traversal";
  // A trailing separator names a directory. resolve() strips it, so "x.svg/"
  // would write the file "x.svg" and silently overwrite another card's output.
  if (/[\\/]$/.test(file)) return "directory";
  if (file.split(/[\\/]+/).some(isReservedComponent)) return "reserved";
  return undefined;
}

function outputPathError(file: string, problem: OutputPathProblem): Error {
  if (problem === "absolute") return new Error(`refusing absolute output path: ${file}`);
  if (problem === "control") return new Error(`refusing control characters in out: ${JSON.stringify(file)}`);
  if (problem === "directory") return new Error(`refusing directory output path: ${file} (out must name a file)`);
  if (problem === "reserved") return new Error(`refusing reserved device name in out: ${file} (Windows cannot create it)`);
  return new Error(`refusing path traversal in out: ${file}`);
}

/**
 * Comparison key for `out` values. Two entries that differ only in separator
 * style (`icons/a.svg` vs `icons\\a.svg`), letter case, Unicode normalization
 * (`café.svg` NFC vs NFD) or trailing dots/spaces name the same file on
 * Windows and on a default macOS volume; treating them as distinct would let
 * the second card silently overwrite the first when rendered there. Keying on
 * the most restrictive platform keeps `validate` and `render` consistent
 * everywhere.
 */
function outputPathKey(file: string): string {
  return posix
    .normalize(file.normalize("NFC").replaceAll("\\", "/"))
    .split("/")
    .map((part) => trimTrailingDotsSpaces(part))
    .filter((part) => part !== "")
    .join("/")
    .toLowerCase();
}

export function safeOutputPath(baseDir: string, file: string): string {
  const problem = outputPathProblem(file);
  if (problem) throw outputPathError(file, problem);
  const base = resolve(baseDir);
  const target = resolve(base, file);
  // A real parent component is a whole ".." segment. `startsWith("..")` would
  // also reject ordinary names like "..hidden.svg", which every platform
  // allows and outputPathProblem() accepts.
  const rel = relative(base, target);
  if (!rel || rel.split(sep).includes("..") || isAbsolute(rel)) {
    throw new Error(`refusing path traversal in out: ${file}`);
  }
  // A symlink inside base can still point outside it, so check the real paths.
  const realBase = realpathLoose(base);
  const realTarget = realpathLoose(target);
  const realRel = relative(realBase, realTarget);
  if (!realRel || realRel.split(sep).includes("..") || isAbsolute(realRel)) {
    throw new Error(`refusing symlink escape in out: ${file}`);
  }
  return target;
}

const CARD_TYPE_SET = new Set<string>(CARD_TYPES);

export class ManifestError extends Error {
  constructor(message: string, readonly path: string) {
    super(message);
    this.name = "ManifestError";
  }
}

/**
 * `vars` is typed as string | number, but manifests are plain JSON: anything
 * else would be interpolated with String() and render "[object Object]",
 * "NaN" or "undefined". Reject it before substitution.
 */
function checkVars(vars: unknown): asserts vars is Record<string, string | number> | undefined {
  if (vars === undefined) return;
  if (typeof vars !== "object" || vars === null || Array.isArray(vars)) {
    throw new ManifestError(`manifest vars must be an object, got: ${Array.isArray(vars) ? "array" : vars === null ? "null" : typeof vars}`, "manifest.vars");
  }
  for (const [key, value] of Object.entries(vars)) {
    if (typeof value !== "string" && !(typeof value === "number" && Number.isFinite(value))) {
      const shown = typeof value === "number" || typeof value === "undefined" ? String(value) : JSON.stringify(value) ?? String(value);
      throw new ManifestError(
        `var "${key}" must be text or a finite number, got: ${shown}`,
        `manifest.vars.${key}`,
      );
    }
  }
}

export interface PreparedCard {
  resolved: Card;
  file: string;
  type: string;
}

/**
 * Substitute vars and validate every card's type and output path without
 * rendering. Shared by `renderManifest` and `svgforge validate`.
 */
export function prepareManifest(manifest: Manifest): PreparedCard[] {
  if (!manifest?.cards || !Array.isArray(manifest.cards)) {
    throw new ManifestError("manifest must contain a cards array", "manifest.cards");
  }
  checkVars(manifest.vars);
  // A JSON theme can be an object with a broken toString; resolveTheme would
  // fall back for it, but a typo'd manifest should be reported, not guessed.
  if (manifest.theme !== undefined && typeof manifest.theme !== "string") {
    throw new ManifestError(`manifest theme must be a string, got: ${describeType(manifest.theme)}`, "manifest.theme");
  }
  const prepared = manifest.cards.map((card, index) => {
    if (!card || typeof card !== "object" || !("type" in card)) {
      throw new ManifestError(`card ${index + 1} is missing type`, `manifest.cards[${index}]`);
    }
    if (card.out !== undefined && typeof card.out !== "string") {
      throw new ManifestError(`card ${index + 1} out must be a string`, `manifest.cards[${index}].out`);
    }
    const resolved = substituteVars(card, manifest.vars);
    if (resolved.theme !== undefined && typeof resolved.theme !== "string") {
      throw new ManifestError(`card ${index + 1} theme must be a string, got: ${describeType(resolved.theme)}`, `manifest.cards[${index}].theme`);
    }
    const type = (resolved as { type?: unknown }).type;
    if (!CARD_TYPE_SET.has(describeType(type))) {
      throw new ManifestError(`card ${index + 1} has unknown type: ${describeType(type)}`, `manifest.cards[${index}].type`);
    }
    const file = substituteString(card.out ?? `${type}-${index + 1}.svg`, manifest.vars ?? {});
    const problem = outputPathProblem(file);
    if (problem) {
      throw new ManifestError(outputPathError(file, problem).message, `manifest.cards[${index}].out`);
    }
    return { resolved, file, type: describeType(type) };
  });
  const seen = new Map<string, number>();
  prepared.forEach(({ file }, index) => {
    const key = outputPathKey(file);
    const first = seen.get(key);
    if (first !== undefined) {
      throw new ManifestError(
        `duplicate output path "${file}" (cards ${first + 1} and ${index + 1})`,
        `manifest.cards[${index}].out`,
      );
    }
    seen.set(key, index);
  });
  return prepared;
}

export function renderManifest(manifest: Manifest): Array<{ file: string; svg: string }> {
  return prepareManifest(manifest).map(({ resolved, file }) => ({ file, svg: renderCard(resolved, manifest.theme) }));
}
