// JSONL object filter: keep lines that are one JSON object (RFC 8259),
// written byte-for-byte in input order, each followed by one LF.
//
// The grader starts this program with no argument. It reads the one file
// in the input directory (<id>.in) and writes <id>.out in the output
// directory. Local grading hands those directories over as
// MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR; in the grader they are
// /input and /output.

const fs = require("node:fs");
const path = require("node:path");

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// The input directory holds exactly one file, named <id>.in.
const names = fs.readdirSync(inputDir).sort();
const inputName = names.find((name) => name.endsWith(".in")) || names[0];
const id = inputName.endsWith(".in") ? inputName.slice(0, -3) : inputName;

// Read the whole file as bytes. Lines are split on LF (0x0A) only:
// a CR is an ordinary byte of its line (JSON white space), U+2028 and
// U+2029 do not end a line, and a final line with no LF still counts.
// Working on the raw bytes means a kept line is written exactly as
// read -- spaces, tabs, a trailing CR, escapes, repeated keys and
// numeric-looking key order all survive, which JSON.stringify of the
// parsed value would not preserve.
const data = fs.readFileSync(path.join(inputDir, inputName));

// Kept lines as [start, end) byte ranges into data, plus their total
// size with one LF each, so the answer is built in a single buffer
// instead of concatenating thousands of slices.
const kept = [];
let keptBytes = 0;

let start = 0;
while (start < data.length) {
  const nl = data.indexOf(0x0a, start);
  const end = nl === -1 ? data.length : nl;

  // Fast gate, exact by the grammar: an object line's first byte
  // after JSON white space (space, tab, CR -- an LF would have ended
  // the line) must be "{". Every other line -- array, string, number,
  // true/false/null, blank, or one starting with a character that is
  // not JSON white space such as a no-break space or form feed -- is
  // dropped without parsing. (UTF-8 lead bytes are all >= 0xC2, so no
  // multi-byte character can masquerade as white space or "{".)
  let i = start;
  while (i < end && (data[i] === 0x20 || data[i] === 0x09 || data[i] === 0x0d)) i++;

  if (i < end && data[i] === 0x7b) {
    // JSON.parse takes exactly what the RFC 8259 grammar takes: it
    // rejects non-JSON white space, bad numbers, bad escapes, raw
    // control characters in strings, and anything after the one
    // value. What remains is to ask whether that one value is an
    // object -- not null and not an array (typeof both is "object").
    let value;
    try {
      value = JSON.parse(data.toString("utf8", start, end));
    } catch {
      value = undefined;
    }
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      kept.push(start, end);
      keptBytes += end - start + 1;
    }
  }

  if (nl === -1) break;
  start = nl + 1;
}

const answer = Buffer.allocUnsafe(keptBytes);
let pos = 0;
for (let k = 0; k < kept.length; k += 2) {
  pos += data.copy(answer, pos, kept[k], kept[k + 1]);
  answer[pos++] = 0x0a;
}

// Always write the answer file, even when nothing passed (including
// a 0-byte input): an empty answer is an empty file, never a lone LF.
fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(path.join(outputDir, id + ".out"), answer);
