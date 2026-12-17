# Product catalog governance

The Product Research Handoff and Phase 9F Research Completion package were inspected read-only. No source product record, evidence artifact, private link, affiliate URL, or identifying material has been copied into vAIne.

## Required progression

Research products enter the app boundary as `research_only`. A product can become consumer-visible only after all of these conditions are independently satisfied:

1. The exact product identity is established.
2. Required physical-label evidence is resolved.
3. Conflicts and practitioner decisions are resolved.
4. Jurisdiction questions are resolved.
5. The product is not discontinued.
6. A practitioner verifies the reviewed facts.
7. A reviewer creates the consumer-safe routine mapping.
8. A catalog reviewer explicitly records `catalog_approved`.
9. Any consumer-visible price has a currency and a verification timestamp.

The source package's `clinically_approved` and `imported` values are preserved as research provenance only. They never grant catalog access.

## Commercial separation

The same boundary covers tools for at-home techniques. A "get the tool"
entry is a synthetic placeholder until a link passes `attachCommercialLinks`
(linked, approved, HTTPS, disclosed); tool ownership affects only which
techniques are doable today, never which are eligible.

Commercial links remain outside product eligibility and ranking. A link attaches only after the product result exists and only when:

- the research package marks the clean destination `linked`;
- a separate commercial reviewer marks it `approved`;
- the destination uses HTTPS; and
- an affiliate or referral relationship has disclosure text.

Synthetic prototype products never receive real commercial links.

## Budget and evidence matching

Budget is a user preference, not evidence of quality or effectiveness. The app applies safety exclusions, appearance-goal matching, and ingredient-evidence scoring first. It then removes products above the user's per-product ceiling and uses lower list price only to break an otherwise equal match. When the user selects no price limit, the strongest evidence and fit still rank first; a higher list price breaks only an otherwise equal tie. Affiliate relationships, commissions, discounts, and merchant placement cannot improve a match score.

Prices can change. A future live catalog must retain currency and a recent verification timestamp, refresh stale prices, and show category-level guidance when it cannot confirm a product falls within the selected budget.

## Beta research preview

On December 15, 2026 the owner authorized 59 screened rows for the general catalog. The importer applies data/catalog-approvals.json only to exact matches of the original reviewed records. Any edits require fresh review. This approval does not verify current prices, resolve existing label issues, clear pregnancy exclusions or authorize commercial destinations. Unresolved products remain held back from recommendations.

## December 15, 2026 additions

The owner approved Epicutis Lipid Serum, The Ordinary Niacinamide 10% + Zinc 1% and OneSkin OS-01 FACE SPF 30 Untinted for US routines. The matching OS-01 SHIELD untinted label is recorded in formulaReview.json. The exact original rows and ingredient evidence are pinned in ownerReviewDecember.json. Changes require fresh review. These additions have ordinary brand links only. Routine priority does not override exclusions. Related research is a topic index and does not imply eligibility.

## December 15, 2026 specialty and price expansion

The owner authorized US products from the named brands only after identity, ingredients, pricing and availability checks. The 17 exact records in src/data/expansionReview.json are paired with the brand ingredient listings in src/data/formulaReview.json. These records include the product page URL, USD cents and, where needed, size. No new sunscreens or affiliate destinations were enabled. Snapshot changes require renewed review. A brand page and order control establish a listed offer, not guaranteed inventory or medical clearance.

Use the directory to distinguish facial candidates, other care and research records. User-selected filters remain in force. Foreign-currency products cannot be evaluated against USD limits. Keep the reasons in src/data/reviewReasons.json aligned with catalog holds as new information arrives. The directory tests check coverage. Devices, ingestible products and unsplit kits stay outside facial product matching.

Run the catalog and personalization tests after a workbook refresh. Check that brand-specific labels, allowed slots, AM and PM timing, formula matching, commercial controls and budget limits still hold before distributing a build.

## Dedicated care areas and US sun review

Area checklists are selected by the user. They do not assign body conditions from facial photos. Each area option is checked separately. No named option is supplied when there is no eligible product. The device path uses the technique library and requires saved screening answers, the selected tool and a manual review acknowledgement. No needling protocol is provided.

The review file retains product and Drug Facts URLs, size, price in cents and declared ingredients. Hero's label text spells the green tea species differently from the brand page. Its structured DailyMed record identifies green tea leaf. Badger's package declares sunflower oil, beeswax and tocopherol. OneSkin BODY has 14% zinc oxide. The body formulas are restricted to body use. Hold conflicting tinted face formulas and unconfirmed reformulations. No affiliate links are added.
