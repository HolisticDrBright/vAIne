# Skin analysis evaluation

The app continues to use its existing live service. The Perfect Corp adapter is isolated from production. No accounts, keys, or real photos are part of these checks.

Run with Node 24 from the repository root.

- node scripts/regression/check-perfect.mjs
- node scripts/regression/check-quality.mjs
- node scripts/regression/compare-experts.mjs /external/path/ratings.json

The final command reads an array of independent ratings. Example synthetic row:

    [{"metric":"texture","stratum":"lighting_A","usable":true,"expert":70,"current":[65,68],"perfect":[69,70]}]

Each pair represents a first capture and a separate repeat under controlled conditions. Use null for a retake. Mark intentionally unusable images with usable false and expert null. Never include personal identifiers, images, URLs or account information in ratings. Use separately consented adults, two blinded graders, varied devices and lighting, and externally labeled skin tone strata. Never infer a person's skin tone from model output. Align the direction and meaning of each metric before comparing. Report matched errors with accepted counts and false acceptance on unusable photos. Do not silently remove failures. Inspect subgroup differences and record provider versions before drawing conclusions. Do not compare historical scores from different engines.

The production app uses a provisional 0.65 reporting threshold for cosmetic tags and zones. This is a presentation rule, not an accuracy estimate. Five points is a review prompt, not evidence of a biological change.

## Before any external pilot

Confirm the vendor contract, original-image retention, deletion and regional processing. Perfect Corp documents 30 days for processed outputs. Obtain separate front-image consent. Existing Anthropic consent does not cover this vendor. Verify free units and enforce a server-side reservation with no paid fallback. Keep credentials server-side. Use a freshly re-encoded portrait and validate actual dimensions. Never log ticket URLs, responses, masks, or images. Only the documented US upload host is accepted. Confirm any regional difference before changing that allowlist.

The adapter requests eight SD categories and reads raw scores. Display scores are adjusted. Neither dedicated zone scores nor calibrated confidence should be inferred from a single whole-face score. A real response must be checked against this adapter before integrating the service into the app.

https://docs.perfectcorp.com/reference/ai_skin_analysis/section/overview/use-cases
https://yce.perfectcorp.com/ai-api/api-pricing
