# 6.6.1 — Combat movement and readability

Five improvements to the 3D battles:

1. Hold either Shift key to sprint at 1.55 times walking speed. Speed builds smoothly, with a modest camera field-of-view change. Aiming, attacks, reloads and F interactions stop sprinting; F stops movement immediately.
2. Short additive saber ribbons follow the blades during attacks, including Maul’s two blade ends, paired blades and Grievous’s four sabers. Samples and geometry are bounded per blade; hidden thrown weapons leave no held-weapon trail.
3. A reticle target panel identifies the aimed enemy and displays health and shield status. Static scenery occludes the panel, and defeated targets disappear.
4. Brief enemy material flashes and distinct hit, shield and defeat confirmations make attack outcomes clearer. Original material emission is restored after the flash and when an encounter resets.
5. Dedicated ammunition/reload and ability meters show progress, cooldown seconds and insufficient energy. The older combat status line uses the same energy requirement for its ready text.

Validation: module syntax and formatting checks, temporary Chromium gameplay checks for movement, the F lock, target visibility, impact feedback, reload completion, cooldown display and multi-blade trails. Existing automated tests were not run.
