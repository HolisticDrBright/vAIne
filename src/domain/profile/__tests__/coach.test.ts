import { describe, it, expect } from 'vitest';
import { auditShelf, daysSince, matchLabels, toggleUse } from '../coach';
import { emptyLocalProfile, parseLocalProfile } from '../localProfile';
import { approvedPrototypeCatalog } from '../../../data/prototypeCatalog';

describe('daily coach', () => {
  it('keeps the two periods separate and allows undo after reload', () => {
    const now = '2026-12-12T12:00:00Z';
    const am = toggleUse(emptyLocalProfile, now, 'am:cleanse', 'Cleanse');
    const pm = toggleUse(am, now, 'pm:cleanse', 'Cleanse');
    const saved = parseLocalProfile(JSON.parse(JSON.stringify(pm)));
    expect(saved?.uses).toHaveLength(2);
    expect(toggleUse(saved!, now, 'am:cleanse', 'Cleanse').uses).toEqual([
      pm.uses![0],
    ]);
  });
  it('counts calendar days across a month boundary', () =>
    expect(daysSince('2024-02-28', new Date(2024, 2, 1))).toBe(2));
  it('reports incomplete coverage without fabricating matches', () => {
    expect(auditShelf([], []).gaps).toHaveLength(3);
    expect(matchLabels('   ', approvedPrototypeCatalog)).toEqual([]);
    const p = approvedPrototypeCatalog[0];
    expect(
      matchLabels(p.brandName + ' ' + p.productName, approvedPrototypeCatalog),
    ).toContain(p);
  });
});
