const blockers = new Set<() => boolean>();

export function registerUpdateBlocker(busy: () => boolean): () => void {
  blockers.add(busy);
  return () => { blockers.delete(busy); };
}

export function assertUpdateIdle() {
  if ([...blockers].some(busy => busy())) throw new Error('有扫描或未确认的单据，暂不能重载应用');
}
