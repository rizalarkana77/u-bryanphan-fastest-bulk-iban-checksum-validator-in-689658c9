// Fastest Bulk IBAN Checksum Validator (ISO 13616 mod-97), pure Node.
//
// Grading mode: every /input/<id>.in -> /output/<id>.out, one candidate
// IBAN per line, output "<CC> VALID" / "<CC> INVALID" ("XX INVALID" when
// fewer than 2 leading ASCII letters). Local mode: no /input files ->
// stdin -> stdout (the public sample).
//
// Speed notes: the whole file is processed as raw bytes in one pass.
// Spaces are dropped and letters uppercased on the fly into a reused
// 40-byte scratch buffer; no per-line strings, regex, or BigInt. The
// mod-97 walk uses the rearranged order (chars 4..end, then 0..3) with
// r = (r*10 + d) % 97 for digits and r = (r*100 + v) % 97 for letters
// (v = 10..35), which is exactly the ISO 13616 checksum. Structural
// checks (length 15..34, CC + 2 check digits + alphanumerics) are fused
// into the same scan, and output lines are accumulated in one array and
// joined once per file.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const scratch = new Uint8Array(40);
// Prebuilt "<CC> VALID" / "<CC> INVALID" strings for all 676 country
// codes, so the hot loop never allocates a result string.
const RESULT: string[] = [];
for (let a = 65; a <= 90; a++)
  for (let b = 65; b <= 90; b++) {
    const cc = String.fromCharCode(a, b);
    RESULT.push(cc + ' INVALID', cc + ' VALID');
  }

function processBuffer(buf: Buffer): string {
  const out: string[] = [];
  const n = buf.length;
  let i = 0;
  while (i < n) {
    // Scan one line, cleaning into scratch.
    let len = 0; // cleaned length (may exceed scratch; only first 40 kept)
    let bad = false; // non-alphanumeric (after space strip) seen
    while (i < n) {
      let c = buf[i++];
      if (c === 10) break; // \n ends the line
      if (c === 32 || c === 9 || c === 13) continue; // strip space/tab/CR
      if (c >= 97 && c <= 122) c -= 32; // uppercase
      if (len < 40) scratch[len] = c;
      len++;
      if (!((c >= 65 && c <= 90) || (c >= 48 && c <= 57))) bad = true;
    }
    if (len === 0 && i >= n) break; // trailing newline: no extra candidate

    const c0 = scratch[0], c1 = scratch[1];
    const hasCC = len >= 2 && c0 >= 65 && c0 <= 90 && c1 >= 65 && c1 <= 90;
    if (!hasCC) {
      out.push('XX INVALID');
      continue;
    }
    let valid = !bad && len >= 15 && len <= 34 &&
      scratch[2] >= 48 && scratch[2] <= 57 &&
      scratch[3] >= 48 && scratch[3] <= 57;
    if (valid) {
      let r = 0;
      for (let k = 4; k < len; k++) {
        const c = scratch[k];
        r = c >= 65 ? (r * 100 + c - 55) % 97 : (r * 10 + c - 48) % 97;
      }
      for (let k = 0; k < 4; k++) {
        const c = scratch[k];
        r = c >= 65 ? (r * 100 + c - 55) % 97 : (r * 10 + c - 48) % 97;
      }
      valid = r === 1;
    }
    out.push(RESULT[((c0 - 65) * 26 + (c1 - 65)) * 2 + (valid ? 1 : 0)]);
  }
  return out.length ? out.join('\n') + '\n' : '';
}

let files: string[] = [];
try {
  files = readdirSync('/input').filter((f) => f.endsWith('.in'));
} catch { /* no /input: local mode */ }

if (files.length) {
  mkdirSync('/output', { recursive: true });
  for (const f of files) {
    const id = f.slice(0, -3);
    writeFileSync('/output/' + id + '.out', processBuffer(readFileSync('/input/' + f)));
  }
} else {
  process.stdout.write(processBuffer(readFileSync(0)));
}
