I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These commands ran in @BOX@/app moments ago, on the library that is installed there. Under each is what it printed. Rely on what they printed, and do not check it against the library again. Look in the library only for what you still need to know.

where the free camera's controls use its speed: each use of the camera's speed in the usual controls, and the lines around it

```
$ grep -nE 'camera[.]speed|Epsilon|angularSensitivity|inertia' node_modules/@babylonjs/lite/lib/camera/free-camera-controls.js
9:* - Inertia: movement decays smoothly (camera.inertia, default 0.9)
36:		crY += dx / camera.angularSensitivity;
37:		crX += dy / camera.angularSensitivity;
54:		const moveSpeed = camera.speed * Math.sqrt(dt * dt / 1e5);
84:		const inertia = camera.inertia;
85:		const moveEpsilon = camera.speed * .001;
86:		const rotEpsilon = camera.speed * .001;
87:		cdX *= inertia;
88:		cdY *= inertia;
89:		cdZ *= inertia;
90:		crX *= inertia;
91:		crY *= inertia;
92:		if (Math.abs(cdX) < moveEpsilon) cdX = 0;
93:		if (Math.abs(cdY) < moveEpsilon) cdY = 0;
94:		if (Math.abs(cdZ) < moveEpsilon) cdZ = 0;
95:		if (Math.abs(crX) < rotEpsilon) crX = 0;
96:		if (Math.abs(crY) < rotEpsilon) crY = 0;
```

# Fast fly camera for a big world

Our open-world map is huge, and the library's free camera crawls across it. Please write `src/big-world-fly.ts` exporting:

```ts
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void;
```

It gives the camera the library's keyboard and mouse fly controls on that canvas, with one change: every movement key (W/A/S/D, the arrows, and the keys that rise and sink) moves the camera 20 times as far as the library's default controls move it while the key is held. Mouse look must stay exactly as the library's default: the same drag turns the camera by the same total amount once it has come to rest.

The returned function removes the controls: no listeners left on the canvas and nothing of ours left running each frame.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
