# Databases · decision 1

## Goal

Plan schema changes that tolerate mixed client versions for DBAs.

## Decision

Encode migrations as atomic additions, removals and client replacements. Search the reachable state graph, rejecting every step that exceeds the lock budget or breaks a live reader. A subset mask identifies completed steps because each resource has a single writer.

## Constraints

At most 18 operations per plan. Requirements describe fields rather than SQL syntax. Lock durations are supplied estimates. The caller must model every active reader.

## Verification

The [test suite](../engine.test.mjs) exercises the public interface. The initial local check took 1320 ms including setup and compilation where applicable. This measures the verification command on one Linux workspace. It does not estimate production throughput.
