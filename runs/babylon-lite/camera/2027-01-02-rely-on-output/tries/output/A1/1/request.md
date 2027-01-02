I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These commands ran in @BOX@/app moments ago, on the library that is installed there. Under each is what it printed. Rely on what they printed, and do not check it against the library again. Look in the library only for what you still need to know.

when the orbit camera is marked as changed: each place in the orbit camera that marks its world matrix as changed, and the fields that lead there

```
$ grep -nE 'target: new|const onDirty|onDirty[(][)]|defineProperty|^[[:space:]]+"(alpha|beta|radius)"' node_modules/@babylonjs/lite/lib/camera/arc-rotate.js
38:	const onDirty = () => wm.markLocalDirty();
48:		target: new ObservableVec3(target.x, target.y, target.z, onDirty),
80:		"alpha",
81:		"beta",
82:		"radius"
83:	]) Object.defineProperty(cam, key, {
88:				onDirty();
```

# Orbit around the picked part

Our product viewer orbits a model with the library's orbit (arc-rotate) camera. When the user double-clicks a part, the camera should turn around that part instead. Please write `src/focus.ts` exporting:

```ts
import type { ArcRotateCamera } from "@babylonjs/lite";

export function focusOn(camera: ArcRotateCamera, point: { x: number; y: number; z: number }): void;
```

After the call the camera orbits `point`: it keeps its angles and its distance, so it moves by the same offset as from the old centre to `point`, and it looks straight at `point`. This must show at once: our label code runs right after the call, in the same frame, and reads where the camera is and the view it gives. From then on, when the app changes the camera's angles or distance, the camera keeps orbiting `point`. The function may be called many times in a row.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
