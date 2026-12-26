const assert = require("node:assert/strict");
const { update } = require("./revision_editor.js");
const original = { rev: 1, text: "a" };
const next = update(original, 1, "b");
assert.deepEqual(next, { rev: 2, text: "b" });
assert.equal(original.text, "a");
assert.deepEqual(update(next, 2, "c"), { rev: 3, text: "c" });
assert.throws(() => update(next, 1, "stale"), /Revision conflict/);
console.log("Revision model tests passed");
