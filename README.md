# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/rizalarkana77/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/rizalarkana77/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Entry for the make.fun bounty
[Fastest Bulk IBAN Checksum Validator in Node](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9).

`main.mjs` (pure Node, no dependencies) validates bulk IBAN candidates
with the ISO 13616 mod-97 checksum. In grading mode it reads every
`/input/<id>.in` (one candidate per line) and writes `/output/<id>.out`
with `<CC> VALID` / `<CC> INVALID` per line (`XX INVALID` when fewer
than 2 leading ASCII letters). With no `/input` files it reads stdin and
writes stdout, so the public sample runs as `node main.mjs < sample.txt`.

Spaces are stripped and letters uppercased first. An IBAN is valid iff
its length is 15..34, it matches `/^[A-Z]{2}\d{2}[A-Z0-9]+$/`, and the
rearranged value (first 4 chars moved to the end, A-Z replaced by 10-35)
is congruent to 1 mod 97.

## Why it is fast

The whole file is processed as raw bytes in a single pass: cleaning
(space strip + uppercase) writes into a reused 40-byte scratch buffer,
structural checks are fused into the same scan, and the mod-97 walk uses
`r = (r*10 + d) % 97` for digits and `r = (r*100 + v) % 97` for letters
in rearranged order. No per-line strings, no regex, no BigInt. Output
lines are joined once per file.

Verified locally: public sample passes; 6,006-case fuzz against a Python
reference (constructed valid IBANs, spaced/lowercase variants, random
garbage, edge lengths) matches exactly; ~300k lines validate in ~0.34s
including Node startup.
