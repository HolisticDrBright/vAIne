---
name: bright-engineering
description: Use for vAIne feature planning, implementation, debugging, review, UI changes, security checks and release readiness. Select only relevant steps.
---

# vAIne engineering
Follow AGENTS.md and inspect package scripts and existing tests first. Keep trivial edits small. Never publish a release or touch production data without authorization.

## Plan substantial changes
- Challenge the riskiest assumption with a concrete failure case. Ask only about unresolved choices that affect behavior or safety.
- Write a short spec with user outcome, non-goals, acceptance examples and failure states.
- Trace affected interfaces, data ownership and migration or rollback needs. Prefer existing patterns.
- For major designs seek a fresh reviewer when authorized, providing requirements and proposed design without advocacy. Otherwise perform a separate adversarial pass and label it self-review. Resolve findings before implementation.

## Build and diagnose
- For behavior changes add a failing test for one observable outcome, confirm the expected failure, implement the smallest fix, rerun and refactor. If automation is unavailable record a reproducible manual check.
- For bugs reproduce, isolate the first incorrect state, test one hypothesis at a time and retain a regression case.
- Review the final diff for unrelated edits, error handling, concurrency and compatibility. Rank findings by impact and cite locations.

## Verify by risk
- Exercise affected flows in an available Expo simulator or device. Check cold launch, background/resume, denied permissions and offline recovery. Browser checks alone cannot verify native behavior.
- Test screen-reader labels, large text, touch targets and focus order. Compare startup or list responsiveness before and after performance changes.
- Check session expiry, sign-out cache clearing and account switching with synthetic users. Ensure sensitive profile data stays out of logs, analytics and notifications. Before release verify build profile, version and native dependency compatibility.
- For security findings trace untrusted input to impact, attempt to disprove each finding with existing controls and distinguish confirmed issues from hypotheses. Use isolated fixtures only.
- Before release run applicable lint, type checks, tests and build. Check rollback feasibility. Report exact checks, failures, skipped checks and remaining risks. Never claim untested behavior passed.
