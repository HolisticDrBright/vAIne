import type { SkinAnalysis } from './skinAnalysisSchema';

// Operational presentation thresholds, not calibrated probabilities.
export const OBSERVATION_FLOOR = 0.65;

export function filterLiveObservations(result: SkinAnalysis): SkinAnalysis {
  const tags = result.observationTags.filter(tag =>
    tag === 'referral.consider_professional_review' ||
    (result.tagConfidence[tag] ?? 0) >= OBSERVATION_FLOOR);
  const zones = Object.entries(result.facialZones).filter(([,zone]) =>
    zone && zone.confidence >= OBSERVATION_FLOOR);
  const filtered = tags.length !== result.observationTags.length ||
    zones.length !== Object.keys(result.facialZones).length;
  if (!filtered) return result;
  // Free-form summaries and suggested goals may echo a suppressed observation.
  // Leave referrals intact even when ordinary cosmetic suggestions are removed.
  return {
    ...result, observationTags: tags,
    facialZones: Object.fromEntries(zones),
    tagConfidence: Object.fromEntries(Object.entries(result.tagConfidence).filter(([tag])=>tags.some(t=>t===tag))),
    visibleTendencies: [], routineGoals: [],
    summary: 'Some details were uncertain and have been left out. Repeat in even light before changing your routine.',
    limitations: [...result.limitations,'Lower-confidence observations were excluded from product matching.'],
  };
}

export function qualityRetake(result: SkinAnalysis): string | null {
  const issues = result.imageQuality.issues;
  if (issues.includes('possible_photo_of_screen')) return 'Use the camera directly instead of photographing a screen.';
  if (issues.includes('exposure_hides_skin_detail') || issues.includes('too_dark') || issues.includes('too_bright'))
    return 'Face a window in indirect daylight. Avoid shadows and glare.';
  if (issues.includes('blurred')) return 'Clean the lens, steady the camera and wait for focus.';
  if (issues.includes('face_partly_hidden') || issues.includes('face_not_centered'))
    return 'Keep your full face inside the guide and move hair away from your skin.';
  if (issues.includes('heavy_makeup_or_filter')) return 'Turn off filters and retake without heavy makeup.';
  if (issues.includes('inconsistent_angle')) return 'Keep your phone at eye level for all three views.';
  return null;
}
