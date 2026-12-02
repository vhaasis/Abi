import assert from "node:assert/strict";
import { notenpunkte, percentBW, schluessel } from "../js/grading.js";
// Beispiel Lehrerfreund (Sonderfall BW): 16 von 60 = 26,6 % → aufgerundet 27 % → 2 NP
assert.equal(percentBW(16, 60), 27);
assert.equal(notenpunkte(16, 60), 2);
assert.equal(notenpunkte(100, 100), 15);
assert.equal(notenpunkte(95, 100), 15);
assert.equal(notenpunkte(94, 100), 14);
assert.equal(notenpunkte(33, 100), 3);
assert.equal(notenpunkte(32, 100), 2);
assert.equal(notenpunkte(19, 100), 0);
assert.equal(notenpunkte(0, 100), 0);
assert.equal(percentBW(29, 30), 97); // 96,67 → 97
assert.deepEqual(schluessel(100).map(r => r.minBE), [95,90,85,80,75,70,65,60,55,50,45,40,33,27,20,0]);
console.log("grading: alle Tests bestanden");
