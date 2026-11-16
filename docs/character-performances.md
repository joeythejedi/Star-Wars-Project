# Character performances

Every character has a three-second battle preparation and a 3.6-second victory routine. These are authored joint animations with distinct beats, body turns, arm gestures and footwork; roots and collision never move.

Preparations play after touchdown, before special introductions and during Boss Battle countdowns. Victory routines play after a won boss round, before mission extraction and on a successful return to the ship. Defeats use preparation/recomposition rather than victory. Enter skips battle films; moving cancels ship performances. Pauses and open ship dialogs stop their relevant clocks.

| Character | Preparation | Victory |
| --- | --- | --- |
| Mace Windu | Vaapad resolve | Council’s unbroken resolve |
| Aayla Secura | Ataru crescent ready | Ryloth crescent steps |
| Kit Fisto | Nautolan shoulder stretch | Mon Cala splash-step |
| Ki-Adi-Mundi | Cerean two-front focus | Measured double acknowledgement |
| Luminara Unduli | Mirialan opening circle | Temple lantern turn |
| Shaak Ti | Guardian’s flowing guard | Togruta fan salute |
| Commander Cody | 212th deployment orders | 212th chest-tap salute |
| Aurra Sing | Long-rifle sight check | Assassin’s rifle salute |
| Pre Vizsla | Death Watch armour check | Darksaber standard raised |
| Admiral Trench | Admiral’s battle calculation | Admiral’s six-hand approval |
| Quinlan Vos | Kiffar shadow check | Shadow agent’s shoulder roll |
| Adi Gallia | Tholothian crosswind guard | Crosswind ribbon steps |
| Saesee Tiin | Iktotchi storm scan | Storm-wing acknowledgement |
| Commander Wolffe | Wolfpack range check | Wolfpack shoulder beat |
| Echo | ARC interface calibration | ARC comeback shuffle |
| Pong Krell | Besalisk four-arm challenge | Fallen general’s four-fist stomp |
| Hondo Ohnaka | Pirate’s hat-tip bargain | Ohnaka’s profit jig |
| Bossk | Trandoshan claw stretch | Hunter’s stalking shuffle |
| Wat Tambor | Pressure-seal inspection | Foreman’s pressure-suit waltz |
| Poggle the Lesser | Hive lord’s wing mantle | Spire court’s wing fan |
| Tarfful | Wookiee war drums | Chieftain’s thunder steps |
| Darth Vader | Dark Lord’s measured challenge | Imperial acknowledgement |
| Yoda | Grand Master’s spring stance | Small master, great delight |
| Mother Talzin | Coven’s spirit circle | Nightsister levitation revel |
| Embo | Kyuzo hat-brim guard | Kyuzo hat-dip kickstep |
| Cad Bane | Duros hat-and-boots check | Bounty hunter’s heel-toe |
| Jango Fett | Mandalorian jetpack check | Mandalorian rocket-pop salute |
| Savage Opress | Nightbrother ground breaker | Nightbrother pounding triumph |
| Darth Sidious | Hidden Sith uncoiling | Emperor’s crooked revel |
| General Grievous | Four-saber deployment | General’s mechanical wheel |
| Plo Koon | Kel Dor shelter stance | Rescuer’s grateful salute |
| Anakin Skywalker | Skywalker shoulder roll | Hero of the Republic |
| Captain Rex | Captain’s paired-pistol check | 501st captain’s two-step |
| Ahsoka Tano | Twin-blade crossing | Togruta heel-turn |
| Obi-Wan Kenobi | Soresu invitation | Negotiator’s courtly finish |
| Darth Maul | Dathomir staff sweep | Crimson heel-stamp turn |
| Count Dooku | Makashi courtly invitation | Count’s cloak flourish |
| Asajj Ventress | Predator’s crossed wrists | Twin-fang serpentine turn |
| Darth Plagueis | Essence circle awakening | Muun alchemist’s ascendance |
| Padmé Amidala | Naboo marksman’s check | Senator’s cross-step wave |

Earlier-era archive performances:

| Character | Preparation | Victory |
| --- | --- | --- |
| Darth Malgus | Armoured challenge | The broken gate |
| Revan | The balanced blade | A chosen path |
| Bastila Shan | Meditation into guard | Shared resolve |
| Satele Shan | Forge guardian sweep | Valley restored |
| HK-47 | Targeting servo check | Contract verification |
| Qui-Gon Jinn | Living Force salute | A moment of stillness |
| Depa Billaba | Cloister guard salute | The ward is safe |
| Yaddle | Council spring stance | A quiet celebration |
| Darth Bane | Rule of strength | Strength remains |
| Darth Traya | Silent invitation | The lesson closes |
| Sifo-Dyas | A moment foreseen | Warning answered |
| Jocasta Nu | Archivist’s measured salute | The volume returns |
| Darth Zannah | Dread-weave preparation | A lesson kept |
| Darth Marr | Iron commander’s challenge | Command restored |


Sifo-Dyas, Jocasta Nu, Darth Zannah and Darth Marr add eight routines in `src/characters/animation/second-expansion-dances.js`. They share the existing arrival/victory performer and reversible joint poses.


6.57 adds Sabine Wren’s Painted armour check / Spectre flourish and Darth Nihilus’s The silent hunger / A world falls silent. The shared catalogue now contains 130 entrance/victory routines.
