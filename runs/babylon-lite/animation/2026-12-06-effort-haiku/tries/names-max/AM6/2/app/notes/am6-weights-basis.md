# am6 weights: basis for notes/am6-weights.json

Status: inferred from the type declarations in `animation-api.d.ts`. Nothing was run.
Babylon Lite is not installed in the app (no `node_modules/@babylonjs/lite`), `package.json` declares no dependencies, so 1.39.0 is not pinned anywhere I can see, and there is no README or earlier notes to check against.

## Values

| Key | Value under normalized weights (written) | Value if the unfilled weight blends toward rest |
|---|---|---|
| aloneHalfY | 2 | 3 |
| aloneHalfTurnDegrees | 90 | 45 |
| bothHalfY | 4 | 4 |
| bothThreeQuartersY | 4 | 4 |

## Reading used (normalized weights)

- `Spine` has no parent, so its local y is its world y. Rest is y = 4 with identity rotation.
- `AnimationPropertyMixStrategy` (`animation-group.d.ts`) takes the weight and running total in `accumulate`, and the total again in `finish`. Read that as: sum the weighted samples, then divide by the total weight. Weights are then relative, so a lone clip plays at full strength at any weight.
- Both clips at 0.5: (0.5 * 2 + 0.5 * 6) / 1 = 4.
- Both clips at 0.75: (0.75 * 2 + 0.75 * 6) / 1.5 = 4.
- Weak supporting hint: `_writeUncontestedPointerTracks` (`weighted-pointer-mixer.d.ts`) writes tracks that only one group drives, with no blend toward a base. That is the pointer path, not the bone path.

## Not confirmed

- The declarations contain no mixing arithmetic, so all four values are inferred.
- The alone pair is the open question. If the library instead blends the unfilled weight toward the rest pose, the alone pair is y = 3 and 45 degrees. The both-clip values stay 4 under that reading.
- I took `enableAnimationBlending` (`weighted-gltf-mixer.d.ts`) as the "skeletal blending" switch. If you meant `enablePropertyAnimationBlending`, the answer may differ. Neither declaration includes mixing code.
- Not answered: what happens at total weight 0. That matters for a fade-out.
- Not answered: both-clip rotation. B has no rotation track, so the result depends on whether a missing track counts as rest.

## How to settle it (needs the library)

Create the manager with an engine, call `enableAnimationBlending`, play A alone at weight 0.5, run one update, and read `Spine` y.

- 2: weights are relative. A lone clip cannot fade to rest by weight, so an idle clip is needed to cross-fade into.
- 3: the unfilled weight blends toward rest. A lone clip can fade out by weight.
