import { test } from "node:test";
import a from "node:assert/strict";
import { plan } from "./src/index.ts";
const steps = [
  { id: "drop", drop: ["a"], needs: [], lock: 2 },
  { id: "upgrade", client: "web", reads: ["b"], needs: [], lock: 0 },
  { id: "add", add: ["b"], needs: [], lock: 1 },
];
test("expand before switch before contract", () => {
  for (const order of [steps, [...steps].reverse()])
    a.deepEqual(plan(["a"], { web: ["a"] }, order, 2), [
      "add",
      "upgrade",
      "drop",
    ]);
});
test("live legacy clients, lock limits and cycles exclude dangerous plans", () => {
  a.equal(plan(["a"], { old: ["a"] }, steps, 2), null);
  a.equal(plan(["a"], {}, steps, 1), null);
  a.equal(
    plan(
      ["a"],
      { web: ["a"] },
      [...steps.slice(0, 2), { ...steps[2], needs: ["drop"] }],
      3,
    ),
    null,
  );
  a.throws(() => plan([], {}, [steps[0], steps[0]], 2));
});
