# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.7.28] - 2026-12-22

### Fixed

- Commands reject options they would otherwise ignore: `render` no longer
  accepts common style flags (`--theme`, `--width`, `--bg`, ...) and points
  at the manifest instead, `demo` rejects `--scale`, and `themes`/`types`
  reject extra arguments. Supported invocations are unchanged.
- `out` paths containing control characters (U+0000–U+001F), DEL or the
  Unicode line separators (U+2028/U+2029) are now rejected by both `render`
  and `validate` with `refusing control characters in out`, instead of
  `render` writing unportable file names while `validate` rejected only
  line terminators. The schema description and the README, SECURITY.md and
  CONTRIBUTING.md path-confinement notes now match the 2.7.25+ rule: parent
  components are refused while harmless dotted names (`v1..2.svg`,
  `..hidden.svg`) stay allowed.

## [2.7.27] - 2026-12-21

### Fixed

- Card commands reject unknown flags instead of silently ignoring them: a
  typo such as `svgforge banner --titel Hello` now exits 1 with
  `unknown flag: --titel` instead of rendering a different card. Repeated
  flags and dash-prefixed values keep working, and `--help` after a card
  command prints the help.

## [2.7.26] - 2026-12-21

### Fixed

- `out` names that merely start with dots (for example `..hidden.svg`) are no
  longer refused as path traversal. Only a real parent-directory component is
  rejected, and the `realpath` check still confines every output to the
  destination directory.
- The published manifest schema no longer rejects `out` names that merely
  contain dots (`v1..2.svg`, `nested/..hidden.svg`), so `svgforge validate`
  agrees with `svgforge render`.

## [2.7.25] - 2026-12-21

### Fixed

- `out` file names that merely contain dots (for example `v1..2.svg` or
  `nested/..hidden.svg`) are no longer refused as path traversal. Only a real
  parent-directory component (`..`, including the Windows `.. ` spelling) is
  rejected, so `validate` and `render` still confine every output to the
  destination directory.

## [2.7.24] - 2026-12-21

### Fixed

- `terminal` `prompt` and `mark` `shape` no longer crash with a bare
  `TypeError: Cannot convert object to primitive value` when a manifest passes
  an object. Both are coerced with `textValue()` now: objects are rejected by
  field name (`terminal prompt must be text`, `mark shape must be text`), while
  the `"$"` / `"squircle"` defaults and scalar values keep working.

## [2.7.23] - 2026-12-21

### Fixed

- A non-string `theme` (e.g. `{"toString": null}`) no longer crashes with
  `TypeError: Cannot convert object to primitive value`. `resolveTheme()` only
  looks up string keys, and `render`/`validate`/`preview` report non-string
  manifest and card themes with their path (`manifest.theme`,
  `manifest.cards[n].theme`).

## [2.7.22] - 2026-12-21

### Fixed

- `out` path identity and Windows reserved-name checks trim trailing dots/spaces
  in linear time instead of with a backtracking regex, so a path component with
  a very long run of dots or spaces can no longer stall `validate` or `render`
  (CodeQL `js/polynomial-redos`).

## [2.7.21] - 2026-12-21

### Fixed

- Duplicate `out` detection now also folds Unicode normalization (NFC), so
  `café.svg` spelled NFC and NFD is rejected as the same file on default macOS
  volumes, and trims trailing dots/spaces per component, which Windows ignores
  (`icon.svg.` and `icon.svg ` collide with `icon.svg`).
- Windows reserved device names (`CON`, `PRN`, `AUX`, `NUL`, `COM1-9`,
  `LPT1-9`, with or without an extension) are rejected in any `out` path
  component with `refusing reserved device name in out: ...`, in both
  `validate` and `render`, instead of failing mid-run with a raw OS error.

## [2.7.20] - 2026-12-20

### Fixed

- A hostile JSON value (e.g. `{"toString": null}`) in a numeric, URL, language,
  id or label-color field no longer crashes with a bare `TypeError: Cannot
  convert object to primitive value` before the field is reported. Numeric
  fields accept numbers and non-empty numeric strings only (`numericValue`),
  text-like inputs are checked with `textValue` first, and rejected values in
  messages are shown with the exported `describeValue`, which never throws.
  Affected: `skills` level, `progress`/`gauge`/`rating` values, `donut` items,
  `links`/`figure` urls, `code` lang, `sparkline`/`radar` titles,
  `radar` levels, `rating` count, `gauge` min/max, `contributions` weeks,
  `badge` label color and `banner`/`mark` gradients.

## [2.7.19] - 2026-12-20

### Fixed

- A card `type` that cannot be stringified (e.g. `{"toString": null}`) is
  reported as `card N has unknown type: ...` (path `manifest.cards[n].type`)
  instead of crashing with a bare `TypeError: Cannot convert object to
  primitive value`; the numeric-field error messages use the same safe
  description.
- Duplicate `out` detection compares paths case-insensitively and treats `\`
  as a separator, so `icons\a.svg` vs `icons/a.svg` and `Icon.svg` vs
  `icon.svg` are rejected instead of silently overwriting each other on
  Windows or a default macOS volume.

## [2.7.18] - 2026-12-20

### Fixed

- `out` paths that end with a separator (`same.svg/`, `nested/`) are rejected
  with `refusing directory output path: ... (out must name a file)` instead of
  writing a file and silently overwriting another card's output. `validate`
  reports it under `manifest.cards[n].out`, and the published schema rejects it.

## [2.7.17] - 2026-12-20

### Fixed

- `steps` and `pills` reject non-finite list entries (`NaN`, `Infinity`) with
  `steps item must be a finite number` instead of rendering the literal text
  (or dropping the entry), and valid falsy scalars (`0`, `false`) are kept
  instead of being filtered out.

## [2.7.16] - 2026-12-20

### Fixed

- The exported card functions reject a non-numeric corner radius (`NaN`,
  `Infinity`, a negative number or a string) instead of shipping an invalid
  `rx`/`ry` attribute (or breaking the XML when the value contains a quote).
  JSON manifests already reported it as `invalid radius for <card> card`.

## [2.7.15] - 2026-12-20

### Fixed

- `project` tags wrap onto new rows instead of being drawn outside the card;
  the card height grows with the rows so no pill is clipped.
- CLI value flags reject a missing value: `--title --width 500` no longer
  titles the card `--width` (and applies the width), a trailing `--title` is
  an error instead of being ignored, and `--item` without a value fails
  loudly. Dash-prefixed values such as `--min -10` keep working.

## [2.7.14] - 2026-12-20

### Fixed

- Card text errors name the manifest field instead of an internal id:
  `steps`, `pills`, `callout`, `compare` and `checklist` report
  `steps title must be text` rather than `id must be text`, and a rejected
  object is shown as a clipped JSON preview (`got: {"a":1}`) instead of
  `[object Object]`.

### Docs

- The `terminal`, `links` and `project` commands in `ALL-SVG-FORMS.md` now
  reproduce the checked-in examples: the terminal title and lines match
  `examples/demo.json`, `links` passes `--link` (and the flag table documents
  `--link` instead of the non-existent `--no-link`), and `project` shows
  32 card types and 22 themes instead of 16.

## [2.7.13] - 2026-12-20

### Fixed

- Non-text card fields are named instead of crashing with
  `value.replace is not a function`: `escapeXml`/`svgId` now coerce scalars
  and reject objects, and `banner` tag/logo, `cover` kicker, `mark` letter,
  `profile` avatar, `project` description/tags, `links` item text, `divider`
  label and `timeline` items are normalized before string methods run.
  `banner` and `mark` validate `gradient` before destructuring it.
- `stats`, `skills`, `chart`, `columns`, `donut`, `radar`, `profile` and
  `timeline` no longer throw `Cannot read properties of null` when an items
  array contains a `null` entry.

## [2.7.12] - 2026-12-20

### Fixed

- `out` path confinement is enforced consistently on every platform:
  Windows drive-relative (`C:icon.svg`) and UNC/rooted (`\\server\share`,
  `\icon.svg`) paths are rejected, the containment checks use
  platform-aware `isAbsolute()`, and `validate` no longer accepts `.`/`./`
  (which resolves to the output directory) when `render` refuses it.
- Manifest numeric fields (`width`, `height`, `radius`, `borderWidth`,
  `opacity`) accept only numbers and non-empty numeric strings. Booleans,
  arrays, objects and `null` fail with the field name instead of coercing
  (`opacity: null` used to render an invisible card).
- The exported card functions reject a non-finite or non-positive card size
  instead of emitting `width="NaN"`, a negative width or `height="Infinity"`.

## [2.7.11] - 2026-12-20

### Fixed

- `validate` now dry-runs every card in memory after the schema, path, type
  and theme checks, so a manifest that would make `render` throw is reported
  as invalid (`manifest.cards[i]: ...`) in both the text and `--json` output
  instead of passing CI.
- Missing required card options are reported by name, e.g.
  `banner title is required` or `donut items must be an array`, instead of a
  bare `Cannot read properties of undefined`.

## [2.7.10] - 2026-12-20

### Fixed

- Text wrapping and truncation count and slice by code point instead of
  UTF-16 code unit, so an emoji is no longer cut into a lone surrogate and
  rendered as U+FFFD in `wrapLines` output (`quote`, `project` descriptions),
  `mark` letters, `social` initials and `profile` avatars.
- Manifest `opacity` above 1 and `borderWidth` above 16 are rejected with the
  field name instead of being silently ignored at render time (`wrap` drops
  opacity >= 1, `borderAttr` drops widths > 16). The schema now caps
  `borderWidth` at 16 like the CLI, and `opacity` keeps its `maximum: 1`.

## [2.7.9] - 2026-12-20

### Fixed

- XML-invalid code points in text (NUL and other C0 controls, lone
  surrogates) are replaced with U+FFFD before escaping. A single control
  character in a title or label made the whole SVG unparseable.
- `donut`, `chart` and `columns` reject a non-text `unit` with the field name
  instead of rendering `[object Object]`.
- `--shadow` is applied even when the card text contains the literal
  `feDropShadow`; the check now looks for the filter element.
- `--radius 0` is accepted (square corners), matching the manifest schema and
  renderer, instead of being rejected as a non-positive integer.

## [2.7.8] - 2026-12-20

### Fixed

- Manifest `vars` must be an object of text or finite numbers. Object,
  array, boolean, null, `NaN` and `Infinity` values were interpolated with
  `String()` and rendered `[object Object]`, `true`, `null`, `NaN` or
  nothing, even though the JSON schema already forbids them (`render` and
  `preview` do not run the schema).
- `terminal` and `code` reject a missing line entry or a non-finite number
  instead of rendering the literal text `undefined`/`NaN`/`Infinity`.

## [2.7.7] - 2026-12-19

### Fixed

- Text fields (`counter` value/prefix/suffix, `sparkline` and `gauge` unit,
  `stats`/`project`/`profile` item values, `timeline` dates and labels) reject
  objects and non-finite numbers with the field name instead of rendering
  `[object Object]`/`NaN`.
- `sparkline --smooth` keeps the path midpoint finite on huge card widths, so
  no `Infinity` coordinate is emitted.

## [2.7.6] - 2026-12-19

### Fixed

- `wave --animate` attaches each animation to its own wave path. The three
  `<animateTransform>` elements were siblings of the paths, so they all
  animated the shared group with conflicting values instead of moving the
  layers independently.
- A malformed card in a manifest (for example `items` that is not an array)
  now fails with `invalid <type> card options: …` instead of a bare
  `TypeError` that did not say which card broke.

## [2.7.5] - 2026-12-19

### Fixed

- `divider` without a label clamps its bars on cards narrower than the accent
  bar, so no negative `width` is emitted.
- `compare` defaults the column headers to `A`/`B` like the CLI and reports
  non-text values with a clear error instead of a raw `TypeError`.

## [2.7.4] - 2026-12-19

### Fixed

- `counter` rejects a non-finite numeric `value` instead of silently rendering
  `NaN`/`Infinity` into the SVG. String values (e.g. `"1.2k"`) stay allowed.

## [2.7.3] - 2026-12-19

### Fixed

- `chart` clamps its bar width, so cards narrower than the label column no longer emit negative `width` attributes.

## [2.7.2] - 2026-12-19

### Fixed

- `scaleSvg` scales fractional intrinsic widths/heights too, so `--scale` no
  longer silently does nothing for a manifest size like `100.5`.
- `terminal`, `code` and `pills` reject non-text array entries with a clean
  error and coerce numbers, like `steps`.
- `divider`, `progress`, `skills` and `figure` clamp derived widths, so tiny
  cards and long labels no longer emit negative `width` attributes.

## [2.7.1] - 2026-12-19

### Fixed

- `contributions` and `timeline` honor `--radius` and `--font` instead of
  hardcoding 16px corners and system font stacks.
- `badge` honors `--width`: the label and value segments scale
  proportionally, keeping each text centered in its half.

## [2.7.0] - 2026-12-19

### Added

- `--height` now applies to every card type. Cards size to their content by
  default; an explicit height grows (or shrinks) the canvas, so the flag is
  no longer silently ignored outside `banner`, `cover`, `wave`, `divider` and
  `figure`. `mark` also honors it instead of always using the width.

## [2.6.7] - 2026-12-19

### Fixed

- `figure` clamps the image and clip-path height to 1px, so a captioned
  card shorter than 76px no longer emits a negative `height` (an error for
  `<image>`/`<rect>` that hid the image entirely).
- `rating` and `radar` truncate a fractional `--count`/`--levels` before
  using it, so the drawn stars/rings match the printed value instead of
  `Array.from` silently dropping the fraction.
- `contributions` honors `--width` like every other card instead of always
  using the content-derived width.

## [2.6.6] - 2026-12-19

### Fixed

- `gauge` keeps its arc finite when `min`/`max` span most of the double
  range: the fraction falls back to half-scaled terms instead of
  `Infinity / Infinity`, which shipped `stroke-dasharray="NaN ..."`.
- `donut` normalizes item values by the largest one before summing, so a
  sum that would overflow to `Infinity` no longer collapses every segment
  to 0% and zero-length dashes.
- `sparkline`, `chart` and `columns` compute their extremes without
  spreading the values array, which overflowed the stack at ~100k items.
- `scaleSvg` (the `--scale` flag) never rounds a dimension below 1px, so
  `--width 1 --scale 0.1` no longer produces an unrenderable `width="0"`.

## [2.6.5] - 2026-12-19

### Fixed

- `wave`, `skills`, `progress` and `sparkline` keep derived geometry finite
  for huge card widths: the wave sine phase is reduced before scaling and its
  sample loop is bounded, and bar/plot sizes multiply the fraction first.

## [2.6.4] - 2026-12-19

### Fixed

- `chart` and `columns` bars no longer overflow to `Infinity` for extreme
  finite values; `sparkline` centers equal or overflowing ranges instead of
  emitting a `NaN` path, and `sparkline`/`gauge` labels no longer print
  `Infinity`.
- `wave` bounds its path sampling, so a very large width no longer exhausts
  memory.
- `steps` coerces non-string items and rejects objects with a clear error
  instead of a raw `TypeError`.

## [2.6.3] - 2026-12-19

### Fixed

- `skills`, `rating` and `radar` guard non-finite options: a non-numeric
  skill level no longer emits `width="NaN"`/`NaN%`, a non-numeric rating
  count no longer emits `NaN/NaN`, and a non-numeric radar level count
  falls back to the default grid.
- `mixHex` parses 4- and 8-digit hex colors like `hexToRgb`, so alpha digits
  no longer shift the mixed channels.

## [2.6.2] - 2026-12-19

### Fixed

- `--border-width` is honored by every outlined card: it was ignored by
  `badge` (outline style), `columns`, `contributions`, `counter`, `figure`,
  `gauge`, `radar`, and `sparkline`.
- `examples/badge.svg` matches the current renderer again, and a test keeps
  `examples/*.svg` in sync with `examples/demo.json`.

## [2.6.1] - 2026-12-19

### Fixed

- `render` and `demo` resolve symlinks before writing, so an output path can no
  longer escape the output directory through a symlinked component.
- Manifest card `width`, `height`, `radius`, `borderWidth`, and `opacity` are
  coerced to finite numbers (and bounded) before they reach SVG attributes,
  closing an attribute-injection hole in `render`.
- `svgforge preview` answers `400 Bad Request` for a malformed request target
  instead of crashing the server.
- Unknown theme names and `{{var}}` placeholders no longer resolve to
  `Object.prototype` members such as `constructor` or `__proto__`.
- `donut` rejects non-finite or negative item values instead of emitting
  `NaN`/`Infinity` into the SVG.

## [2.6.0] - 2026-12-18

### Added

- Published `schema/svgforge.schema.json` (JSON Schema 2020-12) for manifests:
  top-level shape, the 32 card types, common style options, and safe `out`
  paths. Shipped in the npm package and accepted through the optional
  `$schema` key on the `Manifest` type.
- `svgforge init [dir]` scaffolds `svgforge.json` (banner + stats) and
  `assets/README.md` with the render command and a README snippet. Existing
  files are preserved unless `--force` is passed, and the generated manifest
  renders with `svgforge render svgforge.json -o assets`.
- Exported `contrastRatio` and `relativeLuminance` for auditing theme and
  custom colors.
- `svgforge preview [manifest] [--port 4321]` serves a loopback gallery of
  every rendered card. It re-reads the manifest on each request, serves only
  declared outputs, and reports manifest errors in the page.
- `svgforge preview` now accepts repeatable `--set key=value` overrides,
  matching `render`.
- `svgforge preview` live reload: the gallery subscribes to a loopback-only
  `/events` SSE endpoint, and a debounced `fs.watch` on the manifest directory
  reloads open tabs on save. Event streams and the watcher close with the
  server; no runtime dependencies were added.
- `svgforge validate manifest.json` checks a manifest without writing files:
  the published JSON schema, path confinement and duplicate `out` checks
  (shared with `renderManifest`), unknown card types, and unknown themes.
  Success prints the card count, types, and output paths; any problem exits 1
  with a specific message.
- `svgforge validate --json` prints one machine-readable object on stdout
  (`ok`, `cards`, `types`, `outputs`, `errors` with `path` + `message`) and
  keeps diagnostics off stdout. Exit codes are unchanged.
- `validate` and `render` accept `-` as the manifest path and read JSON from
  stdin, enabling `cat manifest.json | svgforge validate --json -`.

### Changed

- Theme records are frozen and shared, color overrides use a bounded
  per-process memo, and manifest schema parsing is cached by path + mtime in a
  small LRU instead of a permanent singleton. Rendered SVG output is unchanged.
- Built-in themes now meet WCAG AA contrast: `text` and `muted` reach 4.5:1
  against both background stops, and `accent` reaches 3:1. Eight themes had
  their muted color adjusted, and `solarized-light` also had its text color
  darkened. `midnight` output is unchanged.
- Documented static-by-default motion, `role="img"` labels, and color-override
  caveats in the README.
- Expanded CLI tests to cover all 32 card commands, common style/output flags,
  `contributions --file`, and required-flag/enum validation. `src/cli.ts` line
  coverage is now 96%.
- Contributions heatmap cells are grouped by level color, shrinking the default
  example from ~26 KB to ~20 KB with identical layout.
- Wave cards sample sine paths every 15 px instead of 10 px, shrinking the
  example from ~9.0 KB to ~6.4 KB with the same shape.
- Added a documentation coverage test that verifies every card type has a section, a demo entry, and a rendered example.

### Fixed

- `gauge` now rejects equal `--min` and `--max` bounds with a clear error and
  a non-zero exit instead of rendering `stroke-dasharray="NaN ..."` and
  exiting 0. A collapsed range divided by zero, so the SVG was invalid while
  automation saw success.
- `renderManifest` (and therefore `svgforge render` and `svgforge preview`)
  now rejects two cards that resolve to the same output path instead of
  silently overwriting the first file. The error names the path and both
  card positions. Paths are compared after POSIX normalization, so `a.svg`
  and `./a.svg` collide.

### Security

- Upgraded `vitest` and `@vitest/coverage-v8` to 5.1.0, clearing the dev-only
  dependency advisories. Added tests for mark shapes, syntax comments, shadow
  helpers, and CLI scale/border flags.

## [2.5.3] - 2026-10-29

### Changed

- Releases are now published to npm from GitHub Actions using trusted publishing (OIDC), with provenance and no long-lived npm tokens.

## [2.5.2] - 2026-10-29

### Fixed

- Re-released as 2.5.2 because npm's registry left 2.5.1 in an unusable staged state (`409 Cannot publish over previously staged version`). No code changes from 2.5.1.

### Added

- npm package metadata: `publishConfig.access`, `prepack`, `prepublishOnly`, `sideEffects`, `bugs`, and the npm-facing files list.
- `examples/`, `ALL-SVG-FORMS.md`, and `CHANGELOG.md` now ship in the npm tarball.
- README install paths for `npm install -g`, `npx`, and the library package.

### Fixed

- `svgforge` now runs when invoked through the npm bin symlink. The entry-point check resolves real paths instead of comparing the symlink path to `dist/cli.js`.
- `contributions` accepts `seed` and `density` in manifests, matching the CLI. `examples/demo.json` now really uses its seed.
- `demo` and help output report 32 cards and 22 themes instead of the stale 24 / 16 counts.
- README Node badge and example tags now say Node 22+.

## [2.5.0] - 2026-09-29

### Added

- `--opacity` on every card (`0`–`1` or `0`–`100`).
- 32 card types and 22 themes, including `profile`, `steps`, `pills`, `callout`, `compare`, `social`, `checklist`, and `cover`.
- `--shadow`, `--scale`, and `--border-width` (`0` hides the outline).
- Theme gallery under `examples/themes/`.

### Changed

- `--shadow` is applied once in `wrap()`, not both in the card and in `wrap()`.
- `callout` uses `*` for `tip` and `i` for `info`.
- `links` card renders plain pills by default; pass `--link` to enable anchors (previously `--no-link` to disable).
- `contributions` card uses title `"Contributions (sample)"` when `--seed` is set and no `--title` is given.
- README: Node.js requirement updated to 22+.
- README: exports list updated to match current public API.
- README: path confinement section rewritten to reflect actual substitution-then-check order.

### Fixed

- `figure` places its `clipPath` inside `<defs>`.
- `rating` clips only the partial star.
- Removed "v1 call sites keep working unchanged" claim after public API was narrowed.
- Removed personal project names (ctxpack, hookyard, envsentinel) from examples.
- Removed contradictory "do not feed untrusted manifest" warning (check runs on substituted path).

### Security

- User strings go through `escapeXml` (`&`, `<`, `>`, `"`, `'`).
- `svgforge render` refuses `out` paths that contain `..` or are absolute.
- `figure` accepts only `https://` URLs without credentials.
