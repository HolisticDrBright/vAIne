import type { AnalysisMode } from './analysisService';

export function canProcessCheckIn(mode: AnalysisMode, consent: {
  analysis: boolean;
  temporaryDeviceStorage: boolean;
  analysisMode: AnalysisMode;
} | null, count: number): boolean {
  if (!consent) return mode === 'synthetic_demo' && count === 0;
  return consent.analysis && consent.temporaryDeviceStorage && consent.analysisMode === mode &&
    (mode === 'synthetic_demo' || count === 3);
}
