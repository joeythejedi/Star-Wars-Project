# Small-improvement batch 3 · Field journal browsing

The pause-menu journal now searches collected titles, locations and story text; groups by named location; shows matching/collection counts; clears search; orders newest discoveries first; folds individual records; expands/collapses matching records; identifies the current location; focuses the first result with Enter; and clears a query with Escape. Handling these keys inside the journal leaves combat paused. Collection IDs, progress and actual pickup rules are preserved.

Verification: 575 automated tests pass, including pure journal order/search/isolation checks. Native training/pause review passes real search, grouping, counts, folding, Enter/Escape, current-location context and three viewport layouts, with Story records unchanged. The collected bank is controlled test data; no unaided collection or live Render claim is made. Source/import, formatting and whitespace checks pass. No GitHub Actions are used.
