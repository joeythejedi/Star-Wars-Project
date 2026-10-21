# Combat and distinct worlds · 6.5

The game now has eleven playable heroes, 103 chapters and 23 selectable 3D worlds. This update keeps existing chronicle saves and named outcomes.

## Deployment and difficulty

Mustafar's lava-light setup accidentally translated the entire Three.js scene while terrain queries and camera placement used unshifted coordinates. Light transforms now apply to the lights. The landing point also sits farther forward on the refinery deck, and deployment validates floor support, clearance and distance from the extraction gunship. Retry resets the camera and transient state.

3D deployment briefings offer these independent combat presets. Enemy health, incoming damage, movement speed and deadlines stay at the standard 3D baseline; campaign life rules stay with the chronicle.

| Preset | Player health | Player damage |
| --- | --- | --- |
| Easy | 4× (+300%) | 1.5× |
| Medium | 1.5× | 1× |
| Hard | 1× | 1× |
| Nightmare | 0.5× | 0.8× |

The selected preset is remembered locally. Hero level bonuses apply before the health multiplier. The HUD names the active preset.

## Character changes

- Obi-Wan pushes enemies back 13 metres in unobstructed space. Solid barriers stop displacement; open edges remain dangerous. Anakin pulls enemies from up to 18 metres away to 2.5 metres from him. Both movements resolve over a short interval rather than teleporting through cover.
- Plagueis's primary lightning deals 42 base damage per pulse out to 14 metres. His held right-click barrier absorbs attacks from every direction, spending energy, and he regenerates 2.5 HP per second after five seconds without damage. Environmental danger still bypasses his barrier.
- Dooku's E lightning deals 130 base damage out to 18 metres and breaks shields. Lightning uses line-of-sight checks and branching arcs.
- Ventress's briefing and pause screen explain Predator Strike: 65 base damage to enemies within 3.5 metres, one second of stun, and 10 HP restored per enemy hit, capped at 25 HP. Feedback reports hits and actual healing. Cost: 35 energy; cooldown: eight seconds.
- Grievous has a custom four-arm cyborg rig, four separately animated sabers and six authored 3D chapters. E grants six seconds of complete attack invulnerability and damages nearby enemies while the sabers spin. Cost: 45 energy; cooldown: 18 seconds. He cannot double jump. Falling remains fatal. His established death on Utapau closes his story.
- Blaster characters use recoil, muzzle flashes, aim poses and a staged power-cell reload that returns to the ready stance. Reloading cannot refill a saber user's weapon.

## Republic enemies

Ten clone variants replace generic droid opposition in Dooku, Grievous and Ventress simulator operations: rifleman, bulkier Republic commando, fast ARC trooper, heavy gunner, marksman, rocketeer, medic, engineer, jet trooper and Coruscant Guard grenadier. Their armor markings, equipment, health and tactics differ. Burst fire, warned precision shots, explosives, healing, shielding, lateral dodges and airborne movement use the same collision and damage paths as existing combat.

Dooku's original Serenno intrusion now names a clone raiding team. Ventress's Dathomir story retains Grievous's droids because that defense depicts the established massacre after Dooku's betrayal. Assault reinforcements and commanders respect the chosen faction; results no longer describe every defeated enemy as a droid.

## Worlds

Rishi is removed from the 3D selector and replaced by Rodia: green swamp water, dome-city skylines, mangroves and raised causeways. Plo's original rescue moves there while retaining its internal chapter ID for save compatibility. Rex's canonical Rishi chapter remains available as a 2D story encounter.

Kashyyyk becomes an elevated Wookiee canopy village, with timber bridges, large wroshyr trees and three enterable huts. Hut walls have real collision and open doors. Utapau adds sinkhole gantries and layered city roads. Naboo adds canal courts, palace domes and colonnades. Malastare adds methane-processing lanes, pump machinery, derricks and gas hazards.

Every world has an authored silhouette beyond its arena. Barrier architecture and walking-distance surface details distinguish palace, banking, industrial, crystal, forest and other environments. Ilum's large decorative ice stays outside playable lanes; interior crystals have colliders and objective approaches remain clear.

Plo Koon now uses a sourced 960 × 960 live-action portrait. Credits and the original SVG fallback remain local.

## Review

The existing automated test suite was not run. Review used temporary browser drivers and rendered scenes: all 23 worlds loaded; navigation reached objectives and landmarks across 92 layouts; Mustafar deployed and retried on normal and mirrored layouts; its scene root and actor world coordinates were checked after the light fix. Combat review covered the four exact difficulty modifiers, firing and reload poses, all ten clone tactic configurations, push/pull travel, lightning, barrier absorption, passive healing, Ventress feedback and Grievous's invulnerability and single jump. Syntax and formatting checks are required before handoff.
