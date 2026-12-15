# migrationscope-ts

Plan schema changes that tolerate mixed client versions.

Encode migrations as atomic additions, removals and client replacements. Search the reachable state graph, rejecting every step that exceeds the lock budget or breaks a live reader. A subset mask identifies completed steps because each resource has a single writer.

## Run the checks

Use Node.js 24.12 or newer and npm. From the repository root run the same checks as CI.

```sh
bash verify.sh
```

## Executable example

[Source](src/index.ts) · [Full test suite](engine.test.mjs) · [Design decision](docs/design.md)

The excerpt below comes from the test suite.

```typescript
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
```

## Limits

At most 18 operations per plan. Requirements describe fields rather than SQL syntax. Lock durations are supplied estimates. The caller must model every active reader.

## Further work

Add dialect adapters. See [contribution notes](CONTRIBUTING.md) and [license](LICENSE).
