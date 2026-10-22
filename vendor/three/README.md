# Three.js r180

Vendored from the `three@0.180.0` npm package. MIT licence is in LICENSE.
The minified module and core builds are stored locally so the prototype works
without a CDN. The module's core import was renamed to `./three.core.js` to
match the local filename. No other library changes were made.

https://github.com/mrdoob/three.js/tree/r180

The r180 `GLTFExporter`, `GLTFLoader`, `BufferGeometryUtils` and `SkeletonUtils`
add-ons are also vendored from the same official repository. Their imports were
rewritten to the local module and utility paths. They use the same MIT licence.
