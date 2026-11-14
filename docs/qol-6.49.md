# Ranked quality-of-life work · 6.49

Impact: 100 = greatest player benefit. Ease: 100 = quickest/safest to implement. Total = impact + ease; ties favour the quicker change. These are improvements from a code/UI review, not fifty reproduced defects. Existing search, station directory, direct deployment and ship-avatar return features are extended rather than counted as new features.

| # | Improvement | Impact | Ease | /200 | Status |
|---|---|---:|---:|---:|---|
| 1 | Separate the overlapping Freeplay and Online stations on the dark ship | 96 | 96 | 192 | Complete |
| 2 | Remember offline station setups and Freeplay filters | 93 | 94 | 187 | Complete |
| 3 | Prevent accidental double deployment | 94 | 92 | 186 | Complete |
| 4 | Recover usable launch buttons when returning with browser Back | 92 | 93 | 185 | Complete |
| 5 | Add hero-name search to mode setup selectors | 94 | 90 | 184 | Complete |
| 6 | Add location search to map selectors | 90 | 92 | 182 | Complete |
| 7 | Show a compact final loadout/map/difficulty summary | 90 | 91 | 181 | Complete |
| 8 | Show station distances in the ship directory | 87 | 93 | 180 | Complete |
| 9 | Keep ship interaction prompts from flickering between nearby stations | 91 | 89 | 180 | Complete |
| 10 | Sort the directory nearest-first | 86 | 93 | 179 | Complete |
| 11 | Add a search field to the ship directory | 86 | 92 | 178 | Complete |
| 12 | Mark the currently guided station in the directory | 84 | 93 | 177 | Complete |
| 13 | Add a visible Cancel guide control | 84 | 92 | 176 | Complete |
| 14 | Make guide arrival clearly say the station is ready to open | 85 | 90 | 175 | Complete |
| 15 | Cancel camera dragging whenever a ship dialog opens | 85 | 89 | 174 | Complete |
| 16 | Remember the last used station as a return navigation target | 86 | 88 | 174 | Complete |
| 17 | Add a reset-to-defaults control to every mode setup | 85 | 88 | 173 | Complete |
| 18 | Add saved favourite heroes to setup selectors | 87 | 85 | 172 | Complete |
| 19 | Add saved favourite locations to setup selectors | 84 | 87 | 171 | Complete |
| 20 | Offer recent hero selections as quick picks | 83 | 87 | 170 | Complete |
| 21 | Offer recent location selections as quick picks | 81 | 88 | 169 | Complete |
| 22 | Filter hero choices by saber-capable or ranged role | 85 | 83 | 168 | Complete |
| 23 | Show the number of matching selector choices | 79 | 88 | 167 | Complete |
| 24 | Explain when a selector search has no matches | 78 | 88 | 166 | Complete |
| 25 | Add a clear-search button to selector tools | 77 | 88 | 165 | Complete |
| 26 | Preserve the chosen hero/map while browsing filtered options | 81 | 83 | 164 | Complete |
| 27 | Make Enter in a selector search choose a result instead of deploying | 83 | 80 | 163 | Complete |
| 28 | Let Escape clear an active selector query before closing setup | 77 | 85 | 162 | Complete |
| 29 | Add a shuffle button for a fresh concrete hero/map setup | 80 | 81 | 161 | Complete |
| 30 | Make Boss Battle swap/randomise update remembered choices and summaries | 79 | 81 | 160 | Complete |
| 31 | Explain the selected difficulty using short plain language | 80 | 79 | 159 | Complete |
| 32 | Warn about lethal gaps/lava on the three hazard maps during setup | 82 | 76 | 158 | Complete |
| 33 | Keep launch actions visible on standalone setup pages | 80 | 77 | 157 | Complete |
| 34 | Show an inline departure state while a mode opens | 77 | 79 | 156 | Complete |
| 35 | Report setup validation problems next to the launch controls | 78 | 77 | 155 | Complete |
| 36 | Warn when setup preferences could not be saved | 74 | 80 | 154 | Complete |
| 37 | Improve keyboard focus outlines across station controls | 76 | 77 | 153 | Complete |
| 38 | Increase small menu buttons to reliable touch/controller targets | 75 | 77 | 152 | Complete |
| 39 | Fit station dialogs safely into shorter laptop windows | 77 | 74 | 151 | Complete |
| 40 | Keep advanced selector tools collapsible to avoid crowding | 73 | 77 | 150 | Complete |
| 41 | Add a saved interface text-size preference | 79 | 70 | 149 | Complete |
| 42 | Add a saved high-contrast interface option | 77 | 71 | 148 | Complete |
| 43 | Add a separate saved subtitle-size preference | 76 | 71 | 147 | Complete |
| 44 | Respect reduced motion in menu transitions | 75 | 71 | 146 | Complete |
| 45 | Reduce ship hologram/ring motion when reduced motion is enabled | 74 | 71 | 145 | Complete |
| 46 | Show the actual required target count in the growing duel game | 72 | 72 | 144 | Complete |
| 47 | Show clear success/failure feedback after each duel defence | 76 | 67 | 143 | Complete |
| 48 | Tell the local player explicitly whether they won a duel | 72 | 69 | 141 | Complete |
| 49 | Show exchange progress in the three turn-based duel games | 70 | 69 | 139 | Complete |
| 50 | Return keyboard focus safely after a duel overlay closes | 71 | 67 | 138 | Complete |

## Implementation and verification

- Items 1 and 8–16: ship world/navigation and the native directory/guide/drag/return checks in `scripts/qol-browser-review.mjs`.
- Items 2–7 and 17–40: shared offline setup controls, Freeplay filters, responsive styles and the native search, persistence, reset/shuffle, launch, Back, validation, storage and laptop-layout checks. Existing Boss Battle swap/randomise controls were improved rather than duplicated.
- Items 41–45: shared readability preferences/CSS and native saved text/caption size, contrast and reduced ship-motion checks.
- Items 46–50: pure duel readout tests and all-five native duel completion/focus checks, including a visible result action when the first result control is hidden.

All 495 Node tests pass. Syntax checks cover 467 modules; formatting and diff checks pass. The dedicated QoL browser review, full terminal launch review, all-five duel review, full two-client online review and virtual-controller review pass. Screenshots were inspected at laptop viewports, including 1024×600 and 1440×900. Fixtures use controlled setup/positions/clocks and virtual input; these are not unaided playthroughs or a physical-controller compatibility guarantee. No gameplay save schema was changed. Live Render deployment is separate from publishing this commit.
