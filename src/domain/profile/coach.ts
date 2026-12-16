import { monthlyFocus, pairingRisk } from '../recommendations/personalization';
import type { LocalProfile } from './localProfile';
import { toDateKey } from './planStreak';
import { buildSyntheticRoutine, sharedSignatureActives } from '../recommendations/routineBuilder';
import type { ProductCandidate } from '../recommendations/eligibility';

export const slots = {
  cleanse: 'Cleanser',
  hydrate: 'Moisturizer',
  protect: 'Sun protection',
  support: 'Targeted care',
  weekly: 'Weekly care',
};
export type Item = NonNullable<LocalProfile['shelf']>[number];
export function daysSince(start: string, now = new Date()) {
  return Math.floor((Date.parse(toDateKey(now)) - Date.parse(start.slice(0, 10))) / 86400000);
}
export function routineFor(profile: LocalProfile, products: readonly ProductCandidate[]) {
  if (!profile.routineIntake || !profile.lastCheckIn) return null;
  return buildSyntheticRoutine(profile.lastCheckIn.result, profile.routineIntake, products, {
    trend: monthlyFocus(profile), decisions: profile.productDecisions ?? undefined,
    ownedIds: (profile.shelf ?? []).flatMap((item) => (item.productId ? [item.productId] : [])),
  });
}
export function auditShelf(items: readonly Item[], products: readonly ProductCandidate[]) {
  const known = items.flatMap((item) => products.filter((p) => p.id === item.productId));
  const gaps = (['cleanse', 'hydrate', 'protect'] as const)
    .filter((slot) => !items.some((i) => i.slot === slot))
    .map((slot) => slots[slot]);
  const pairs = known.flatMap((p, i) =>
    known.slice(i + 1).flatMap((q) => {
      if(pairingRisk(p,q)) return [p.productName+' and '+q.productName+' contain a retinoid and an exfoliating acid across the pair. Review before layering.'];
      const shared = sharedSignatureActives(p, q);
      return shared.length ? [p.productName + ' and ' + q.productName + ' share ' + shared.join(', ')] : [];
    }),
  );
  return { gaps, pairs };
}
export function toggleUse(profile: LocalProfile, now: string, key: string, name: string) {
  const day = toDateKey(new Date(now));
  const uses = profile.uses ?? [];
  const filtered = uses.filter((item) => item.day !== day || item.key !== key);
  if (filtered.length === uses.length) filtered.unshift({ day, key, name });
  return { ...profile, updatedAtIso: now, uses: filtered.slice(0, 3000) };
}
export function matchLabels(text: string, products: readonly ProductCandidate[]) {
  const words = (s: string) => s.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
  const tokens = new Set(words(text));
  return products
    .map((product) => {
      const name = words(product.productName);
      const hits = name.filter((word) => tokens.has(word)).length;
      const brand = words(product.brandName).some((word) => tokens.has(word));
      return { product, score: hits && (brand || hits >= 2) ? hits / name.length + Number(brand) : 0 };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map((row) => row.product);
}
