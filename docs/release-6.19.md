# 6.19 — Separate stories and player saves

The E ability name, readiness, cooldown seconds and progress bar now remain beneath health and Force in the same bottom-left panel. Objective notices still fade. The lightsaber stance panel is no longer created; combat posture and directional parries continue to work internally.

The hub follow camera stays inside the hull, including when backing toward the transfer bay. The transfer sign is moved off the camera path and the bay now has a solid shuttle terminal. Both side walls and the rear wall constrain its position before rendering.

The Venator has seven story chapters, one per Republic hero. The dreadnought has nine, one per dark-side/independent hero. Transferring changes the active story and restores its own chapter, difficulty, lives and remembered ship character. The dark dossier explicitly labels Plagueis’s alternate-history prologue and Jango’s pre-war contract. It is an anthology of perspectives, not a claim that every operative was alive or allied during the Clone Wars. Each branch advances only through its own matching pending deployment. Existing completed Republic campaigns remain completed; credits, upgrades and original chronicles are retained.

Players & saves opens on a fresh visit and remains available in the ship header. Six named slots support continuing, starting a fresh player, renaming, manual saving and removing an inactive slot after confirmation. Progress autosaves in the current working records. Switching players snapshots those records and restores the chosen slot, including both fleet stories, upgrades, existing chronicles and checkpoints. A stale tab cannot settle a battle or overwrite a different player’s fleet, chronicle or checkpoint. Saves remain local to the browser and website; they are not cloud accounts or cross-device synchronization.

AI conversations were removed at the user’s request. There is no typed chat, crew code, provider adapter, AI endpoint or API-key requirement. Crew remain as background characters. The Node server has a small `/api/health` endpoint. Open game pages ping it every five minutes and when returning to the tab, without invoking AI or another paid service. Browser suspension and closed tabs prevent a guarantee of continuous free-host uptime.

## Review

Controlled progression checks settled all sixteen branch missions once, verified one hero per branch slot, independent progress/difficulty after reload and preservation of an older completed Republic save with earned upgrades. Browser checks exercised new-player creation, restoring another player’s progress, renaming and stale-tab protection, plus physical ship transfer and the rear-camera bounds. An ordinary S-key walk reached the shuttle terminal with a visible F prompt and no sign blocking the camera; request inspection found only health pings and no provider calls. The HUD check confirmed that the ability remains in telemetry after other notices expire, no stance panel exists, and the Temple story still completes and returns to the next assigned hero.

POST to the retired chat endpoint returns 404; its old GET path remains a read-only health alias for existing Render settings. The health endpoint returns a small successful response. This environment’s network proxy blocked access to the live Render URL, so local checks do not establish the state of the deployed website.
