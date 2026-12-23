import type { LoadedPack, QuizPack } from '../types/quiz';
import { getImportedPacksRaw, purgeExpiredStorageKeys, saveImportedPacksRaw } from './storage';
import { validatePackObject } from './validation';

const bundledModules = import.meta.glob<{ default: QuizPack }>('../data/quizzes/*/pack.json', {
  eager: true,
});

export function isPackExpired(pack: QuizPack, nowMs: number = Date.now()): boolean {
  if (!pack.expiresAt) return false;
  const expiry = Date.parse(pack.expiresAt);
  if (Number.isNaN(expiry)) return false;
  return nowMs >= expiry;
}

export function loadAllActivePacks(nowMs: number = Date.now()): {
  packs: LoadedPack[];
  purgedCount: number;
} {
  const active: LoadedPack[] = [];
  const activeIds = new Set<string>();
  const expiredIds = new Set<string>();

  for (const mod of Object.values(bundledModules)) {
    const candidate = mod && typeof mod === 'object' && 'default' in mod ? mod.default : mod;
    const check = validatePackObject(candidate);
    if (!check.valid) continue;
    if (isPackExpired(check.pack, nowMs)) {
      expiredIds.add(check.pack.id);
      continue;
    }
    if (!activeIds.has(check.pack.id)) {
      active.push({ pack: check.pack, source: 'bundled' });
      activeIds.add(check.pack.id);
    }
  }

  const rawImported = getImportedPacksRaw();
  const keptImported: QuizPack[] = [];
  let removedImported = false;

  for (const item of rawImported) {
    const check = validatePackObject(item);
    if (!check.valid) {
      removedImported = true;
      continue;
    }
    if (isPackExpired(check.pack, nowMs)) {
      expiredIds.add(check.pack.id);
      removedImported = true;
      continue;
    }
    keptImported.push(check.pack);
    if (!activeIds.has(check.pack.id)) {
      active.push({ pack: check.pack, source: 'imported' });
      activeIds.add(check.pack.id);
    }
  }

  if (removedImported) {
    saveImportedPacksRaw(keptImported);
  }
  if (expiredIds.size > 0) {
    purgeExpiredStorageKeys(activeIds, expiredIds);
  }

  return { packs: active, purgedCount: expiredIds.size };
}

export function addImportedPack(pack: QuizPack): void {
  const existing = getImportedPacksRaw()
    .map((item) => validatePackObject(item))
    .filter((r): r is { valid: true; pack: QuizPack } => r.valid)
    .map((r) => r.pack)
    .filter((p) => p.id !== pack.id);
  saveImportedPacksRaw([...existing, pack]);
}

export function removeImportedPack(packId: string): void {
  const existing = getImportedPacksRaw()
    .map((item) => validatePackObject(item))
    .filter((r): r is { valid: true; pack: QuizPack } => r.valid)
    .map((r) => r.pack)
    .filter((p) => p.id !== packId);
  saveImportedPacksRaw(existing);
}
