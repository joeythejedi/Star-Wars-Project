# Maps and living worlds

- `catalog/`: map identities and content lists; preserve saved IDs.
- `layouts/`: encounter routes and placements.
- `geometry/`: reusable primitives, terrain and collision helpers.
- `locations/`: builders for named places.
- `environment/`: lighting, atmosphere and set dressing.
- `life/`: wildlife and background populations.
- `interactions/`: field objects and discoveries.

Keep browser URL selection out of catalogs. Reuse geometry helpers when building locations. Mode launch and progression belong under `../modes/` and `../story/`, not inside meshes.
