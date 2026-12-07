# vAIne

vAIne is an early, standalone mobile prototype for visual skin wellness check-ins. Skin is its only module: it describes visible skin appearance, builds a daily routine, and tracks progress with matched photos. It never diagnoses anything. It is intentionally separate from AI Longevity Pro and every other existing product repository.

## Launch pricing

Launch vAIne free and earn commissions on attributed affiliate purchases. Product purchases are optional. To evaluate the model, compare actual commissions after returns with analysis and operating costs over a 90-day cohort, including repeat purchases. If revenue is insufficient, consider adding a $4.99 monthly subscription alongside affiliates after a separate pricing decision.

## Current prototype

The local prototype contains a synthetic results journey plus a local-only camera beta:

The interface uses a warm premium clinical-spa direction with ivory surfaces, botanical olive accents, editorial headings, and soft rounded cards throughout the phone journey.

1. Scan selection
2. Separate consent for check-in use, temporary device storage, and optional progress tracking
3. Front/left/right camera capture with permission, readiness, review, retake, cancellation, and deletion flows
4. A validated synthetic processing flow with ready, failure, and retry states
5. A high-fidelity “Your Skin Today” overview with support-focus cards
6. An interactive facial-zone explorer that uses the local front capture when available: when on-device face detection succeeds, zone markers and magnified crops align to the user's actual face (labeled "aligned on-device"); otherwise a clearly labeled fixed guide or illustration fallback is shown
6b. On-device ML Kit face detection (local Expo module wrapping the official SDKs) used only for face bounds, landmarks, capture framing checks, and crop alignment — accurate still-image mode with contours, classification, and tracking disabled; no identity recognition or embeddings; geometry stays in memory and never leaves the device
6c. An optional close-up stage that suggests at most three guided detail photos when zone crops lack real pixel detail, with honest reasons and a skip path
7. A routine safety intake with a conservative “prefer not to say” path, named allergen and active-family exclusions, a per-product budget ceiling, and optional “what are you shopping for?” checkboxes (cleanser, exfoliant, moisturizer, wrinkle treatment, and more) or a “let vAIne pick” option that derives the list from the check-in, putting those product types first and adding a pick per type — remembered on the device so it is not repeated every check-in
8. Deterministic, budget-aware AM/PM routines drawn from the product list imported from the Longevity Skincare AI Product Database (`data/product-database/`, `docs/consumer-catalog.md`). Research previews can be browsed. Only approved real products enter a personalized routine. A price verified more than 90 days ago is withheld while the product stays listed. Fictional samples are used only if that list is ever empty. Each step names the product it matched and why, or explains why it stayed category-level (including "held back until their review is complete" when that is the only reason). Two products that share a key active (for example GHK-Cu) are never scheduled together
8a. Product choices on the routine: add a product to your protocol (scheduled first in its step while it still passes your safety and budget answers), mark it not for me (never offered again, with an undo), or explore other listed options for any step or shopping pick and use one instead. Choices are stored on the device as product ids only
8b. A product-list screen showing every listed product and how it matches the current check-in and safety answers
8c. The governance layer made visible: a “How we pick” page stating the matching rules in the order the code applies them, a “why some products are not here” card on the routine with counts per reason, per-product exclusion reasons on the list, and a held-back page listing every product kept from everyone with the reviewer’s reason and the gate it failed
9. An optional, consent-controlled local baseline with real-photo comparison and no invented progress score
10. A remembered, photo-free local profile: the last validated result and the routine answers survive relaunch, the home screen welcomes the person back with shortcuts, and privacy controls show and delete everything remembered
11. Working privacy status and deletion for temporary photos, saved baseline photos, the remembered result, routine answers, the reminder, and plan days
12b. An at-home technique library (gua sha, facial exercise, microcurrent, red light, cupping) modelled like products: zones, observation tags, required tool, exclusion flags, and an evidence note. Techniques are matched by fixed rules from the same intake answers plus the technique questions (implanted device, a medication or condition that makes skin light-sensitive, active breakouts, injectables within 4 weeks, fragile skin or blood thinners, seizure history or heart condition, rosacea or broken capillaries, and a cold sore, infection, or sunburn right now) and the tools owned; the AI never recommends them, and a suggested professional look pauses them all. One session joins the daily plan with a guided timer and a universal stop rule. The five entries were reviewed and approved by the practitioner on 2026-11-17; any future entry starts as a labelled placeholder. The app sets no age gate and never claims a technique is safe for all ages; device techniques defer to the maker's age guidance. Copy validation rejects reshaping, permanent-lift, treatment, cure, and guaranteed-result claims
12a. A shareable progress card that shows consistency (streak, period, focus areas, framing match) and never a score; the person's photos appear only when they switch them on, sample content is labelled fictional on the card, and the image is rendered on demand, handed to the system share sheet, and deleted afterwards
12. An optional once-a-day local reminder with a warm-up screen before the system permission prompt, fixed wording that never mentions skin, scores, or photos, and no push token or server; plus a simple streak of days the plan was marked done, kept as calendar dates only

Signed-in beta testers get a real visible-appearance analysis: the phone re-encodes the three check-in photos, sends them once to the `analyze-skin` Edge Function, which validates them, calls the vision provider with structured output, discards the photos, and returns a schema-validated, photo-free result (`docs/live-analysis-runbook.md`). Without an account, or while the `analysis_enabled` flag is off, the app shows the labelled synthetic sample and uploads nothing; every screen keeps its "sample" labels unless a validated live result is present.

## Safety boundaries

- Cosmetic observations only; no diagnosis of any kind, and no treatment advice.
- At-home cosmetic techniques are allowed and matched by rules, described in cautious appearance language only. Procedures, prescriptions, and supplements stay excluded everywhere, including the analysis prompt.
- No disease, deficiency, organ, systemic-health, or traditional-pattern conclusions from images.
- Skin is the only module. Nail, tongue, and iris ideas have been dropped and must not be reintroduced.
- Only catalog-approved real products can be scheduled in routines.
- Affiliate information must never influence eligibility or ranking.
- Observations are held to the same standard across skin tones (Fitzpatrick I to VI). The prompt asks for equal care and treats exposure that hides skin detail as a retake; the result has no field for skin tone, ethnicity, or ancestry and never will. The labelled photo set and pass criteria are in `docs/skin-tone-testing.md`.

## Privacy boundaries

Demo check-ins run locally. For an enabled live check-in, the signed-in user consents to sending re-encoded photos to vAIne’s analysis service and its vision provider. The service saves a photo-free account result. Account deletion removes that result. Shelf entries, journal entries, and routine preferences stay on this device and are removed by local deletion. Camera access is optional and requested only after consent. Captures remain in the app's temporary device cache unless the user separately opts into progress tracking and confirms that the three photos should be copied into one longer-term local baseline. The app discloses that operating-system backups may include app data. Temporary photos and the saved baseline can be deleted independently, and the privacy screen deletes both. Routine safety answers and the last validated, photo-free result are stored in the app's private on-device storage so the app remembers the person between launches; they are never uploaded, are not tied to an account, and are deleted from the privacy screen.

Future implementation must keep separate consent for analysis, storage, progress tracking, and research. Before a secure beta, saved progress photos need a documented encryption, backup-exclusion, retention, and migration policy.

## Standalone analysis foundations

The project now includes consumer-safe, provider-independent contracts for visible skin observations, structured output validation, deterministic product eligibility, quarantined Phase 9F staging, commercial-link approval, and recommendation-copy validation. Their selective provenance and exclusions are documented in `docs/selective-extraction.md` and `docs/product-catalog-governance.md`.

Analysis now flows through a provider-independent service boundary (`src/domain/analysis/analysisService.ts`): every outcome is a validated completed record, an explicit retake request, or an explicit failure — never a silent substitute. Records and audit entries are structurally photo-free. Two implementations are wired: the synthetic demonstration service and the live service backed by the `analyze-skin` Edge Function (`docs/live-analysis-runbook.md`, `docs/live-analysis-plan.md`).

## Local development

```sh
npm install
npm start
```

Quality checks:

```sh
npm run typecheck
npm run build:web
npm test
npm run regression   # re-runs the fixed photo set against the analysis path; see docs/regression-photo-set.md
```
