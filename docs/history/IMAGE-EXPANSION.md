# Image expansion — release 6.3

The four remaining heroes now use sourced images: young Ahsoka and Rex in live-action Clone Wars-era promotional portraits, plus community illustrations for Ventress and Plagueis. The latter images credit Adam Fisher and Merton Antal respectively. Grievous and Sidious also gain film reference portraits. Source files are unmodified; CSS frames the card illustrations. No image-generation retries or AI upscaling were used.

Geonosis, Coruscant and Naboo landscapes appear in matching briefings and dimmed behind normal ground arenas. Kamino appears in the world gallery. Location matching uses the named location, rather than treating every desert as Geonosis. Unmatched planets retain the original artwork. Set-piece floors retain their original rendering so gaps and fire lanes remain clear. A late-era Dathomir ship image was excluded.

## Six rounds of three

| Round | Three additional places for images |
| --- | --- |
| 1 — Choosing a mission | 1. Chapter-selection thumbnails; 2. Route-choice protagonist portraits; 3. Named-opponent portrait dossiers |
| 2 — Preparing to deploy | 4. Hero portrait in deployment preparation; 5. Location/protagonist image behind the pause overlay; 6. Episode-context dialog image |
| 3 — Following an adventure | 7. Stage checkpoint thumbnails; 8. Between-stage and irreversible-choice dialog imagery; 9. Location/protagonist reference in local-contact dialogs |
| 4 — Remembering the story | 10. Completed journal chapter images; 11. Mission-loss record thumbnails; 12. Six-character epilogue portrait strip |
| 5 — Reviewing and practising | 13. Recovered-fragment illustrations; 14. Recorded-timeline header image; 15. Character-specific training-drill portraits |
| 6 — Exploring the visual references | 16. Four-world Holocron gallery; 17. Four named-opponent reference portraits in the field guide; 18. Full-size location-image viewer |

After the six rounds, four more placements were added: **19. mission-result image; 20. selected character on the operations desk; 21. character thumbnails in saved-adventure shortcuts; 22. selected character on the closed-chronicle panel.**

Locations without a downloaded landscape use their protagonist portrait in record/dialog thumbnails. This is labeled as a protagonist reference rather than an image of the unknown planet or a specific episode scene. Training images follow the character selected by the existing training rules. Browsing images grants nothing and changes no save records. Story and difficulty rules are unchanged.

## Sources and presentation

- [Portrait credits](../../assets/portraits/CREDITS.md) and [revision-pinned source manifest](../../assets/portraits/sources.json).
- [Landscape credits](../../assets/locations/CREDITS.md) and [revision-pinned source manifest](../../assets/locations/sources.json).
- All imagery is local; no remote hotlink is required during play.
- Noncritical thumbnails use lazy loading and asynchronous decoding. Ground location images are shared through an in-memory cache.
- Card illustration framing uses CSS `object-view-box`; unsupported browsers show the original full card rather than a broken image.
- Portrait reference files retain their artists' and owners' copyright. No open image licence was established.

## Review evidence and limits

JavaScript syntax checks and `git diff --check` passed. All 15 sourced portrait/location files matched their recorded SHA-256 hashes. No automated test suites were run, as requested.

Chromium browser exploration opened the nine-character roster, four-location gallery and Geonosis full-size viewer; the four-opponent reference gallery; six training-drill portraits; Geonosis briefing and deployed arena; mobile preparation/pause; photo preview; mission withdrawal and result; an adventure checkpoint/choice dialog; and the six-character epilogue strip. It reported zero failed requests and zero page errors. Loaded roster, gallery and guide images had no decode failures. The 390px viewport had no horizontal overflow.

A separate browser inspection used temporary saved records to inspect completed-chapter and mission-loss thumbnails, recovered fragment imagery, timeline selection/playback, source-context images, three route portraits, the Dooku dossier, a saved-adventure shortcut and the closed-chronicle portrait. It reported no page errors; the closed-chronicle mobile layout had no horizontal overflow. These seeded-record inspections are UI transition reviews, not earned playthroughs or proof of gameplay balance. This pass did not change sound or campaign simulation rules.

## Local follow-up: portrait inspection

Nine keyboard-accessible Holocron portrait buttons open the artwork viewer. Zoom and fit controls provide scrollable inspection; card illustrations also offer their full source, including original credits. The viewer selects the portrait or location source manifest as appropriate and displays the source pixel dimensions. Closing returns focus to the opener. Downloaded image failures fall back to original local SVG artwork without retry loops; subsequent loads can recover. No campaign behavior changes.

The Chromium review opened the Plagueis portrait, switched to the full source, zoomed and scrolled, closed with Escape and verified restored focus, opened a mobile portrait and Geonosis landscape, and simulated a missing Anakin download. The fallback SVG loaded, no page errors occurred, and the 390px viewport had no horizontal overflow. JavaScript syntax and whitespace checks passed. This follow-up remains local and unpushed.
