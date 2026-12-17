import type { LocalProfile } from './localProfile';
import { toDateKey } from './planStreak';
import { routineFor } from './coach';
import type { ProductCandidate } from '../recommendations/eligibility';

export const metrics = {
  overall: 'Overall appearance', hydrationLook: 'Hydrated appearance',
  textureLook: 'Texture', toneEvennessLook: 'Evenness',
  radianceLook: 'Radiance', poreVisibilityLook: 'Pore visibility',
} as const;
export type Metric = keyof typeof metrics;
export const keys = Object.keys(metrics) as Metric[];

export function saveReading(profile: LocalProfile, now: string): LocalProfile {
  const check = profile.lastCheckIn;
  if (check?.mode !== 'live' || check.qualityDecision !== 'accepted' ||
      !Number.isFinite(Date.parse(check.completedAtIso))) return profile;
  const at = new Date(check.completedAtIso).toISOString();
  const entry = { at, scores: check.result.appearanceScores, model: check.modelVersion, prompt: check.promptVersion };
  const readings = [entry, ...(profile.readings ?? []).filter(r => r.at !== at)]
    .sort((a,b) => Date.parse(b.at) - Date.parse(a.at)).slice(0,60);
  return { ...profile, readings, updatedAtIso: now };
}

export function review(profile: LocalProfile, month: string) {
  const days = new Set(profile.planLog?.completedDays.filter(d => d.startsWith(month + '-'))).size;
  const rows = (profile.readings ?? []).filter(r => toDateKey(new Date(r.at)).slice(0,7) === month);
  const latest = rows[0];
  const comparable = rows.filter(r => r.model === latest.model && r.prompt === latest.prompt);
  const first = comparable[comparable.length - 1];
  const compare = first && toDateKey(new Date(first.at)) !== toDateKey(new Date(latest.at));
  const changes = compare ? keys.map(k => ({ key:k, change: latest.scores[k] - first.scores[k] })) : [];
  const focus = changes.filter(c => c.key !== 'overall').sort((a,b) => Math.abs(b.change)-Math.abs(a.change))[0];
  const next = profile.lastCheckIn?.mode === 'live' && profile.lastCheckIn.result.professionalReview.recommended
    ? 'Follow the professional review guidance in your latest result before changing your routine.'
    : days < 4 ? 'Few days were logged. Try a smaller routine and mark each completed day before adding steps.'
    : focus?.key === 'hydrationLook' && focus.change <= -5
    ? 'Review your existing moisturizer step and repeat the photo in matching light before changing products.'
    : 'Keep familiar steps consistent. If you change a product, log one change at a time.';
  return { days, rows, latest, first, changes, next };
}

export function tier(profile: LocalProfile, products: readonly ProductCandidate[], premium: boolean | null) {
  const pool = products.filter(p => p.catalogState === 'catalog_approved' && p.currencyCode === 'USD'
    && p.listPriceCents !== null && (premium===null || (p.listPriceCents > 5000) === premium));
  const plan = routineFor(profile, pool);
  if (!plan) return null;
  const seen = new Set<string>();
  let total = 0;
  const lines: string[] = [];
  for (const [period,steps] of [['AM',plan.am],['PM',plan.pm]] as const) {
    for (const step of steps) {
      const p = step.product;
      const title = period + ' · ' + step.title;
      if (!p || p.listPriceCents === null) { lines.push(title + ' — no priced match'); continue; }
      const repeat = seen.has(p.id);
      const owned = profile.shelf?.some(s => s.productId === p.id);
      if (!owned && !repeat) total += p.listPriceCents;
      seen.add(p.id);
      lines.push(title + '\n' + p.brandName + ' ' + p.productName +
        (owned ? ' · owned' : repeat ? ' · already counted' : ' · $' + (p.listPriceCents/100).toFixed(2)));
    }
  }
  return { lines, total, count:seen.size };
}

const guide: [RegExp,string][] = [
  [/\b(retinol|retinal|retinaldehyde|tretinoin|adapalene|retinoid)\b/i,'Retinoids · Used for texture. May irritate skin.'],
  [/\b(glycolic|lactic|mandelic|salicylic) acid\b/i,'Exfoliating acids · Help loosen surface buildup. Strength and formulation matter.'],
  [/\b(glycerin|glycerol|hyaluronic acid|sodium hyaluronate)\b/i,'Humectants · Attract and hold water at the skin surface.'],
  [/\bceramides?\b/i,'Ceramides · Lipids that support the moisture barrier.'],
  [/\bniacinamide\b/i,'Niacinamide · A form of vitamin B3 used in barrier care.'],
  [/\b(fragrance|parfum)\b/i,'Fragrance · Adds scent. Check your fragrance preference.'],
  [/\b(petrolatum|dimethicone)\b/i,'Protective film · Helps limit moisture loss.'],
];
export function explainLabel(text:string, other = '') {
  const notes = guide.filter(([pattern]) => pattern.test(text)).map(([,note]) => note);
  const [retinoid,acid] = guide.map(([pattern])=>pattern);
  if ((retinoid.test(text) && acid.test(text+' '+other)) || (acid.test(text) && retinoid.test(other)))
    notes.unshift('Potential irritation · Retinoid and exfoliating acid detected. Check directions and ask a professional before layering.');
  return notes;
}
