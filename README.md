# makefun-jsonl-object-filter
[![make.fun · u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/rengorengoku-a11y/makefun-jsonl-object-filter/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/rengorengoku-a11y/makefun-jsonl-object-filter/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)

## Byte-exact JSONL object filter: LF-only line split, JSON.parse decides RFC 8259, kept lines written unchanged — 4/4 public examples byte-identical, 56 hand-derived edge lines, 1,000-deep nesting, 1,000,000-byte lines and a 20,000,000-byte / 100,000-line file verified

`main.ts` (Node 22, standard library only) reads the one `<id>.in` file in the
input directory and writes `<id>.out` in the output directory, holding exactly
the lines that are a single JSON object, in input order, byte-for-byte as read,
each followed by one LF. Arrays, strings, numbers, `true`/`false`/`null`,
malformed JSON, and blank or white-space-only lines are dropped and leave
nothing behind.

## How it works

- **Bytes, split on LF only.** The file is read as a `Buffer` and split at
  `0x0A` and nowhere else. A CR is an ordinary byte of its line, so a CRLF
  line that passes is written with its CR and then the LF; a lone CR, U+2028
  or U+2029 never ends a line; a last line with no LF still counts, and a
  file ending in LF has no extra line after it. (`readline` would drop the
  CR before an LF and end lines at lone CRs, so it is not used.)
- **Exact output.** Kept lines are recorded as byte ranges into the input
  buffer and copied into one pre-sized answer buffer with one LF after each.
  Nothing is re-serialized: `JSON.stringify` would change white space,
  numbers (`1.0`, `1E400`), escapes, repeated keys and the order of
  numeric-looking keys, so the original bytes are what get written —
  leading/trailing spaces and tabs included.
- **RFC 8259 decides.** A cheap exact gate first: an object line's first byte
  after JSON white space (space, tab, CR) must be `{`; every other line is
  dropped without parsing. Candidate lines go to `JSON.parse`, which takes
  exactly what the RFC grammar takes — it rejects non-JSON white space
  (no-break space, form feed, U+2028 beside a value), bad numbers (`01`,
  `+1`, `1.`, `NaN`), bad escapes (`\x41`), raw control characters in
  strings, and anything after the one value — while accepting `{}`,
  duplicate keys, `__proto__` keys and escaped lone surrogate halves
  (`\ud800`). The parsed value must then be an object: not `null`, not an
  array.
- **The answer file is always written**, even when no line passes and even
  for a 0-byte input: an empty answer is an empty file, never a lone LF,
  and the run exits 0.
- **Directories.** The grader mounts `/input` and `/output`; local grading
  passes `MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR` instead. The program
  reads each variable and falls back to `/input` / `/output`.

## Requirement → where it is satisfied

| Requirement (RULES.txt) | Satisfied in |
| --- | --- |
| `main.ts` at repo root, run as `node /bot/main.ts` on Node 22, no argument | `main.ts` (plain JavaScript, `require` of `node:fs`/`node:path` only) |
| Read the one `/input/<id>.in`, write `/output/<id>.out` with same `<id>`; env-dir fallback for local grading | `main.ts`: `MAKEFUN_INPUT_DIR`/`MAKEFUN_OUTPUT_DIR` or `/input`/`/output`; first `.in` file names the `.out` |
| Keep only lines that are one JSON object; drop arrays/strings/numbers/booleans/null/malformed/blank | `main.ts`: `{` gate, then `JSON.parse`, then object-not-null-not-array check |
| Kept lines unchanged byte-for-byte, in order, one LF after each | `main.ts`: byte ranges copied from the input `Buffer`, `0x0A` appended per kept line |
| Line ends at LF only; CR kept; lone CR / U+2028 / U+2029 do not end a line; last line without LF counts | `main.ts`: `indexOf(0x0a)` scan over raw bytes; no `readline`, no trimming |
| Empty file / nothing passes → empty answer file still written, exit 0 | `main.ts`: answer buffer written unconditionally (`mkdirSync` + `writeFileSync`) |
| Standard library only, no network, deterministic | Only `node:fs` and `node:path`; sorted directory listing; no randomness or clocks |
| Sizes/time: 20,000,000 bytes, 100,000 lines, 1,000,000-byte lines, 1,000-deep nesting | Whole-file buffer + native `JSON.parse`; verified locally (below) well inside the 3 s / 10 s caps |
| OSI-approved licence at repo root | `LICENSE` (MIT) |

## Verified locally

- All 4 public examples (`ex1-brief`, `ex2-brief`, `ex3-corners`,
  `p1-practice`) byte-identical to `examples/reference/*.out`; the
  2,000,000-byte practice file runs in ~0.3 s including Node start.
- 56 hand-derived edge lines (CRLF, lone CR inside/between objects, NBSP and
  form feed beside an object, U+2028 inside a string vs beside a value,
  duplicate/`__proto__`/numeric keys, number forms valid and invalid, bad
  escapes, raw tab/CR in strings, lone surrogate escape) with and without a
  trailing LF.
- Empty file, blank-only file, dropped-only file, single `{}` with no LF —
  each writes the correct (possibly empty) answer file.
- 1,000-deep nesting kept; missing/extra/wrong-kind closing mark dropped.
- 1,000,000-byte object line, spaces-only line, object padded with spaces,
  object broken at its end, and a ~900,000-byte multi-byte string object.
- A synthetic exactly-20,000,000-byte, 100,000-line file byte-exact against
  hand-derived expectation in ~0.6 s; reruns produce identical bytes.

## Run it

```sh
mkdir -p in out
cp some-case.in in/
MAKEFUN_INPUT_DIR=$PWD/in MAKEFUN_OUTPUT_DIR=$PWD/out node main.ts
cat out/some-case.out
```

In the grader no variables are set and the program reads `/input`, writes
`/output`, and takes no argument.
