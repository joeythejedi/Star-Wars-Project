# 6.9 — Combat clarity and mission continuity

This release includes the frontier content documented in [6.8](release-6.8.md).

- Blaster collision uses body capsules and swept segments, with a 35% high-hit bonus against unshielded targets. The firing origin respects cover between chest and muzzle. Saber damage commits during the swing, checks facing and cover, and uses character-dependent reach.
- Standard enemy attacks have visible wind-ups. Snipers show a sight line. Standard ranged troops reload after six shots. The target readout shows attack, reload and suppression states. Alternating fire teams advance under covering fire, and close friendly bolts suppress enemies.
- Coruscant has an ordered signal trail and rooftop upload. The freight train has ordered sabotage consoles and an engine decoupling sequence. Venator operations finish with flight-control perimeter defence and fighter launches. These stages gate extraction, including freeplay, without changing boss finales or tutorial lessons.
- Regular mission checkpoints preserve stage, relays, enemy health and positions, squad casualties, props, terminal hacks, reinforcement queues, clocks and mission statistics. Retry restores at least half health, 50 energy and a full magazine. Bosses and tutorials retain full encounter restarts. Checkpoints last only in the current page; campaign failures and finite lives still apply.
- The Venator receives bay lighting, revised fog and ambient light, machinery barriers, deck seams, runway markings, maintenance grates, illuminated bay signs and a holographic control table. High graphics is now the default, with existing lower-cost modes available.
- Radio captions announce mission stages, objective responses and critical health. Decorative distant craft and blaster traffic add movement outside the playable space. Existing civilian threat reactions remain active. No audio was added.
- V swaps camera shoulder. The camera retracts immediately when cover obstructs its current position, then eases out when clear.

Browser review covered actual story deployment, approach/breach, upper-roof slicing and a failed-story checkpoint retry; capsule misses; delayed saber damage and wall blocking; all three final stages; standard enemy wind-ups and reloads; and the three frontier navigation layouts. Syntax, formatting and whitespace checks were also run. Temporary browser drivers were kept outside the repository; no permanent automated gameplay tests were added.
