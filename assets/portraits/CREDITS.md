# Portrait sources

Exact source URLs, Git revisions and SHA-256 hashes are recorded in [sources.json](sources.json). Downloaded reference files are retained unmodified, with display framing handled in CSS. Generated fan-art portraits are explicitly identified below and in the manifest; they are not official film/show images.

| Subjects | Source collection | Image type / credit |
| --- | --- | --- |
| Anakin, Obi-Wan, Padmé, Maul, Dooku, Grievous, Sidious, Plo Koon | [agdnicholson/starwars-characters](https://github.com/agdnicholson/starwars-characters) | Film imagery |
| Young Ahsoka and Rex in Clone Wars armour | [MichaelLarocca/react-dynamic-elements-starwars-cards](https://github.com/MichaelLarocca/react-dynamic-elements-starwars-cards) | Live-action Ahsoka promotional portraits |
| Asajj Ventress | [swccgpc/swccg-vkit-images](https://github.com/swccgpc/swccg-vkit-images) | Community card artwork credited on card to **Adam Fisher** |
| Darth Plagueis | [swccgpc/swccg-vkit-images](https://github.com/swccgpc/swccg-vkit-images) | Community card artwork credited on card to **Merton Antal** |

The two card illustrations are presented through a CSS view box covering their illustration regions. Browsers without `object-view-box` support display the full original card. Full downloaded card files retain their artist and copyright text. These are community illustrations, not film appearances or claims of official endorsement.

Star Wars imagery and characters belong to their respective copyright holders, including Lucasfilm/Disney. Community artwork remains the respective artists’ work. Public availability and attribution do not establish reuse permission; no open image licence was established, and this project grants no image licence. All original SVGs are preserved. Images load from local files rather than remote hotlinks.

Plo Koon uses a 960 × 960 live-action promotional portrait from the Star Wars Characters collection. His original local vector portrait [assets/plo.svg](../plo.svg) remains available as a fallback.

Yoda and Jango Fett use unmodified film portraits from the Star Wars Characters collection. Cad Bane uses community card artwork credited to **Victor Gomez / Flickr**; Savage Opress uses community artwork credited to **Darth Serberus / theforce.net**. The complete credited cards are retained; the game frames the illustration with CSS. Exact source revisions and file hashes are in the manifest.

Talzin and Embo use original local vector illustrations at `assets/talzin.svg` and `assets/embo.svg`. They are fan-art portraits, not downloaded film/show stills or official promotional images. Their 3D appearances are original procedural rigs.

- `../vader.svg`: original vector illustration created for this project; not a film still or licensed production portrait. Vader’s runtime model and Fortress Vader geometry are also original procedural game art.

- `../tarfful.svg`: original vector illustration made for this project. Tarfful’s procedural 3D rig, braids, harness, armour and bowcaster additions are original game art; neither is an official film image or production model.

The ten Clone Wars archive portraits (`mace.svg`, `aayla.svg`, `kit.svg`, `kiadi.svg`, `luminara.svg`, `shaakti.svg`, `cody.svg`, `aurra.svg`, `vizsla.svg` and `trench.svg` in this directory) are original local vector fan art created for this project. Their procedural game rigs and dedicated theatre geometry are also original project art; none are downloaded production stills or models. Star Wars characters and settings remain the property of their respective owners.

## Detailed Clone Wars archive portraits

Mace Windu, Aayla Secura, Kit Fisto, Ki-Adi-Mundi and Luminara Unduli use unmodified film/reference portraits from the same revision-pinned Star Wars Characters collection used by the existing roster. Shaak Ti uses an unmodified animated Clone Wars still from that collection. Exact source paths and hashes appear in `sources.json`. These are third-party imagery, not original project illustrations.

Commander Cody, Aurra Sing, Pre Vizsla and Admiral Trench use detailed generated cinematic fan-art portraits created for this project with OpenAI image generation on 2026-10-31. Cody and Vizsla are shown without helmets. Aurra’s metal antenna was refined in the image tool; Trench depicts his earlier, non-cybernetic appearance. These are not official production photographs, stills or actor portraits. Their native raster dimensions and hashes are recorded in the manifest.

The earlier ten simple SVG illustrations remain in this directory as archived original artwork. The primary portrait lookup now supplies the detailed raster artwork consistently to the ship hub, Freeplay, classic screens and 3D deployment roster. Character-specific CSS framing keeps faces visible across different card shapes without modifying the downloaded originals.

## Further archive portraits

Adi Gallia and Saesee Tiin use unmodified reference portraits from the same revision-pinned Star Wars Characters collection; exact source paths, native dimensions and hashes appear in `sources.json`. Quinlan Vos, Wolffe, Echo, Pong Krell, Hondo Ohnaka, Bossk, Wat Tambor and Poggle use generated cinematic fan-art portraits created for this project on 2026-10-31. They are not official stills or actor photographs. Wolffe’s right cybernetic eye was corrected in the image tool. The new portraits use the same shared lookup and card framing as the existing roster.

Crosshair, Delta Squad, Durge and Bo-Katan PNG portraits are original renders of the project’s procedural character models, generated locally with Three.js. They are not sourced photographs or television artwork.

Wrecker uses an original project vector illustration (`assets/wrecker.svg`), rendered locally to PNG. The scar, clouded eye, demolition armour and skull insignia were authored for this game; no outside image or actor photograph was used.

6.43 introduces a reviewed AI-assisted painted portrait collection under `repainted/`. The collection uses the original production briefs in `tools/portrait-briefs.json`; `repainted/manifest.json` records generated source identifiers, encoded dimensions and hashes. These are generated fan-art game assets, not official stills or actor photographs. Archived originals and their credits remain intact. Savage's credited source is displayed through an SVG viewport that excludes trading-card furniture; the original source file is unchanged. Generation was unavailable for some characters, so their existing credited portraits remain rather than claiming an entirely replaced collection.

Bo-Katan's archived model preview is an original render of the project's refined Nite Owl rig, generated by `scripts/build-roster-portraits.mjs`. It uses no downloaded screenshot. It is a different style from the painted replacements; the entire roster is not claimed to have a uniform painted collection. Original third-party portrait files and their credits are retained.

The local portraits `bokatan.svg`, `commandos.svg`, `crosshair.svg`, `durge.svg`, `quigon.svg` and `yaddle.svg` are original project vector illustrations. The Hunger Games roster uses them instead of procedural 3D model renders; Yaddle's shared portrait lookup also uses the new vector. They use no downloaded franchise imagery.

Darth Bane and Darth Zannah use original, hand-authored illustrated SVG portraits at `bane.svg` and `zannah.svg`. These replace earlier procedural-model renders and are project fan art, not official book or screen artwork.

Darth Vader and Darth Nihilus use original, hand-authored illustrated SVG portraits at `vader.svg` and `nihilus.svg`, replacing the lower-detail archived render assets in the shared character portrait lookup. Crosshair and Durge use the reviewed fan-art portraits. Bo-Katan and Qui-Gon use original vector illustrations.

## Tribute portraits

The shared roster uses the project's painted four-member Delta Squad portrait in `repainted/commandos.webp`, credited in `repainted/manifest.json`. The nine headshots in `illustrated/` are original AI-authored SVG illustrations based on the project's character references for Darth Bane, Depa Billaba, Jocasta Nu, Darth Marr, Sifo-Dyas, Darth Traya, Qui-Gon Jinn, Yaddle and Darth Zannah.

## Earlier-era archive portraits (6.44)

Malgus, Revan, Bastila Shan, Satele Shan and HK-47 use original images generated for this game with OpenAI image generation. The reviewed images are locally encoded as WebP. They are not franchise publicity stills. `era-sources.json` records the files. Qui-Gon uses an original render of the game's own articulated rig, reproducible with `scripts/build-era-portraits.mjs`.

6.57 adds original illustrated Sabine Wren and Darth Nihilus portraits. The editable source artwork is `assets/sabine.svg` and `assets/nihilus.svg`, rasterized locally with CairoSVG to the corresponding PNG files. No actor photographs or downloaded franchise stills are used.

## User-supplied character archive

The active roster now prioritizes portraits from the supplied starwars-characters-master.zip. Eight unmodified files were added for Vader, Bossk, Qui-Gon, Poggle, Barriss, Jocasta, Wat Tambor and Tarfful. The [archive manifest](archive/manifest.txt) lists each roster key, ZIP member path and SHA-256 digest. The original images for Dooku, Adi Gallia, Ki-Adi-Mundi, Kit Fisto, Luminara, Mace Windu, Padmé, Plo Koon, Saesee Tiin and Shaak Ti already matched the ZIP byte for byte and now take priority over alternate portraits. Earlier entries describe the archived alternatives. Rights remain with the original owners.


## Roster display

The picker uses the project's existing helmet illustration for Bo-Katan and the illustrated headshot for Darth Marr. The archive still contains historical model previews. Both model review scripts now write to `browser-review/rigs/` outside the active portrait directory, so running them cannot replace roster art. The game uses the same character lookup for full portraits and small slots.
