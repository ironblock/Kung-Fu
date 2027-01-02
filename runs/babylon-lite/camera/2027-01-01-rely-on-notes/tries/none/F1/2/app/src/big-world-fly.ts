import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/**
 * Fast fly controls for a large world.
 *
 * The library's `attachFreeControl` owns all input: mouse look, key handling, inertia and the
 * rotation settle threshold are untouched. Every movement the library applies in a frame is
 * measured (camera position before and after the library's own per-frame update) and the camera
 * is then pushed a further `EXTRA_FACTOR` times that same displacement. The library's movement
 * for any key (W/A/S/D, arrows, Space/PageUp, Shift/PageDown) is therefore multiplied by
 * 1 + EXTRA_FACTOR = 20, including the inertia tail after a key is released.
 *
 * This is deliberately not done by raising `camera.speed`: the library derives its rotation
 * settle threshold from `speed` too, which would change the final amount a mouse drag turns the
 * camera. Nor does it use `attachConfigurableFreeControl`'s `fastMultiplier`: that scales only the
 * per-frame increment, not the movement-settle threshold, so short key taps would overshoot 20x.
 *
 * Frame hooks: the library pushes its update onto `scene._beforeRender`. That array is not part of
 * the public typings, so it is reached through a narrow cast. The package is pinned to 1.39.0, where
 * that array is what the library itself uses.
 */

const EXTRA_FACTOR = 19;

type BeforeRenderHook = (deltaMs: number) => void;

function beforeRenderHooks(scene: SceneContext): BeforeRenderHook[] {
	return (scene as unknown as { _beforeRender: BeforeRenderHook[] })._beforeRender;
}

function removeHook(scene: SceneContext, hook: BeforeRenderHook): void {
	const hooks = beforeRenderHooks(scene);
	const index = hooks.indexOf(hook);
	if (index >= 0) hooks.splice(index, 1);
}

/**
 * Attach the library's keyboard and mouse fly controls to `camera`, with every movement 20 times
 * as far as the library's default controls move it. Returns a function that removes all listeners
 * and frame hooks added here.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	let beforeX = 0;
	let beforeY = 0;
	let beforeZ = 0;

	// Runs immediately before the library's update, which is pushed just after this one.
	const captureBefore: BeforeRenderHook = () => {
		beforeX = camera.position.x;
		beforeY = camera.position.y;
		beforeZ = camera.position.z;
	};

	// Runs immediately after the library's update. The library's displacement for this frame is the
	// difference from the captured position; add EXTRA_FACTOR times that to position and target.
	// Target is position plus a forward vector that does not change here, so it moves by the same amount.
	const applyExtra: BeforeRenderHook = () => {
		const dx = camera.position.x - beforeX;
		const dy = camera.position.y - beforeY;
		const dz = camera.position.z - beforeZ;
		if (dx === 0 && dy === 0 && dz === 0) return;
		const ex = dx * EXTRA_FACTOR;
		const ey = dy * EXTRA_FACTOR;
		const ez = dz * EXTRA_FACTOR;
		camera.position.set(camera.position.x + ex, camera.position.y + ey, camera.position.z + ez);
		camera.target.set(camera.target.x + ex, camera.target.y + ey, camera.target.z + ez);
	};

	beforeRenderHooks(scene).push(captureBefore);
	const detachLibraryControls = attachFreeControl(camera, canvas, scene);
	beforeRenderHooks(scene).push(applyExtra);

	return () => {
		detachLibraryControls();
		removeHook(scene, captureBefore);
		removeHook(scene, applyExtra);
	};
}
