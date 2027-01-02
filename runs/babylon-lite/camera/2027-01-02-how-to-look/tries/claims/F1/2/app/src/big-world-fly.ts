import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** How many times farther than the library's default fly controls every movement goes. */
const MOVE_MULTIPLIER = 20;

type FrameHook = (deltaMs: number) => void;

/**
 * The scene's per-frame hook list. The render loop calls each entry in order
 * (`for (const cb of scene._beforeRender) cb(dt)`), but the public typings do not expose it.
 */
function frameHooks(scene: SceneContext): FrameHook[] {
	return (scene as unknown as { _beforeRender: FrameHook[] })._beforeRender;
}

/**
 * Attach the library's keyboard and mouse fly controls to `camera`, with every movement
 * (W/A/S/D, arrows, Space/PageUp, Shift/PageDown) scaled by {@link MOVE_MULTIPLIER}.
 *
 * Mouse look is untouched: the library's own handler does the turning, and `camera.speed`,
 * `inertia` and `angularSensitivity` are left as they are.
 *
 * The scaling works on the position change itself. Two per-frame hooks wrap the library's
 * update: one records the camera position just before it runs, the other, just after it runs,
 * multiplies the change the library made by {@link MOVE_MULTIPLIER} and moves the target by the
 * same amount. The library's inertia curve is kept, so every movement is exactly that many times
 * longer, including the slide after a key is released.
 *
 * @returns A function that removes the controls: the canvas listeners and both frame hooks.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	const hooks = frameHooks(scene);
	let startX = 0;
	let startY = 0;
	let startZ = 0;

	// Must be registered immediately before the library's hook, so it runs right before the library's update.
	const recordStart: FrameHook = () => {
		startX = camera.position.x;
		startY = camera.position.y;
		startZ = camera.position.z;
	};

	// Must be registered immediately after the library's hook, so it runs right after the library's update.
	const stretchMove: FrameHook = () => {
		const dx = camera.position.x - startX;
		const dy = camera.position.y - startY;
		const dz = camera.position.z - startZ;
		if (dx === 0 && dy === 0 && dz === 0) return;

		const extra = MOVE_MULTIPLIER - 1;
		const ex = extra * dx;
		const ey = extra * dy;
		const ez = extra * dz;
		camera.position.set(camera.position.x + ex, camera.position.y + ey, camera.position.z + ez);
		camera.target.set(camera.target.x + ex, camera.target.y + ey, camera.target.z + ez);
	};

	hooks.push(recordStart);
	const detachLibrary = attachFreeControl(camera, canvas, scene);
	hooks.push(stretchMove);

	return () => {
		detachLibrary();
		for (const hook of [recordStart, stretchMove]) {
			const index = hooks.indexOf(hook);
			if (index >= 0) hooks.splice(index, 1);
		}
	};
}
