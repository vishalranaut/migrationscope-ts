type Step = {
  id: string;
  needs: string[];
  lock: number;
  add?: string[];
  drop?: string[];
  client?: string;
  reads?: string[];
};
export function plan(
  fields: string[],
  readers: Record<string, string[]>,
  steps: Step[],
  budget: number,
) {
  if (steps.length > 18 || !Number.isFinite(budget) || budget < 0)
    throw Error("invalid bounds");
  const idx = new Map(steps.map((s, i) => [s.id, i]));
  if (idx.size !== steps.length) throw Error("duplicate");
  const written = new Set<string>();
  for (const s of steps) {
    if (
      s.needs.some((k) => !idx.has(k)) ||
      !Number.isFinite(s.lock) ||
      s.lock < 0
    )
      throw Error("invalid step");
    for (const k of [
      ...(s.add ?? []),
      ...(s.drop ?? []),
      ...(s.client ? ["client:" + s.client] : []),
    ]) {
      if (written.has(k)) throw Error("multiple writers");
      written.add(k);
    }
  }
  const blocked = new Set<number>();
  function search(
    mask: number,
    available: Set<string>,
    active: Map<string, string[]>,
  ): string[] | null {
    if (
      blocked.has(mask) ||
      [...active.values()].some((list) => list.some((k) => !available.has(k)))
    )
      return null;
    if (mask === (1 << steps.length) - 1) return [];
    blocked.add(mask);
    for (const [i, s] of steps.entries()) {
      if (
        mask & (1 << i) ||
        s.lock > budget ||
        s.needs.some((k) => !(mask & (1 << idx.get(k)!)))
      )
        continue;
      const schema = new Set(available),
        next = new Map(active);
      for (const k of s.add ?? []) schema.add(k);
      for (const k of s.drop ?? []) schema.delete(k);
      if (s.client) next.set(s.client, s.reads ?? []);
      const rest = search(mask | (1 << i), schema, next);
      if (rest) return [s.id, ...rest];
    }
    return null;
  }
  return search(0, new Set(fields), new Map(Object.entries(readers)));
}
