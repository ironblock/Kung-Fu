import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** Keyboard movement multiplier relative to the library's default fly controls. */
const MOVE_MULTIPLIER = 20;

type BeforeRenderHook = (deltaMs: number) => void;

/**
 * The per-frame hook list the library's render loop walks. It is not part of the public
 * SceneContext type, but the library's own free-camera controls register their update here,
 * and removing our hooks requires it too.
 */
function beforeRenderHooks(scene: SceneContext): BeforeRenderHook[] {
	return (scene as unknown as { _beforeRender: BeforeRenderHook[] })._beforeRender;
}

function removeHook(hooks: BeforeRenderHook[], hook: BeforeRenderHook): void {
	const index = hooks.indexOf(hook);
	if (index >= 0) hooks.splice(index, 1);
}

/**
 * Attach the library's keyboard and mouse fly controls to `camera`, with keyboard movement
 * (WASD, arrows, Space/PageUp, Shift/PageDown) scaled by 20.
 *
 * Mouse look is untouched: the library's controls run unmodified, so drag rotation is identical.
 *
 * How the scaling works: the library's per-frame update moves the camera only in response to key
 * input (mouse drag changes yaw/pitch, not position). So a snapshot taken right before the library
 * update and a check right after it gives exactly this frame's key movement. We add 19 more times
 * that delta and shift the target by the same amount, so the look direction stays the same.
 * Movement from inertia after a key is released is scaled the same way.
 *
 * @returns A function that removes the controls: the canvas listeners, the per-frame hooks, and
 * the tabindex attribute if this call added it. Safe to call more than once.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	const addedTabIndex = !canvas.hasAttribute("tabindex");
	const extraFactor = MOVE_MULTIPLIER - 1;

	let beforeX = 0;
	let beforeY = 0;
	let beforeZ = 0;

	// Runs immediately before the library's update hook.
	const snapshot: BeforeRenderHook = () => {
		beforeX = camera.position.x;
		beforeY = camera.position.y;
		beforeZ = camera.position.z;
	};

	// Runs immediately after the library's update hook.
	const boost: BeforeRenderHook = () => {
		const dx = (camera.position.x - beforeX) * extraFactor;
		const dy = (camera.position.y - beforeY) * extraFactor;
		const dz = (camera.position.z - beforeZ) * extraFactor;
		if (dx === 0 && dy === 0 && dz === 0) return;
		camera.position.set(camera.position.x + dx, camera.position.y + dy, camera.position.z + dz);
		camera.target.set(camera.target.x + dx, camera.target.y + dy, camera.target.z + dz);
	};

	// Order matters: snapshot, then the library's update, then boost. Nothing else runs in between.
	beforeRenderHooks(scene).push(snapshot);
	const detachLibrary = attachFreeControl(camera, canvas, scene);
	beforeRenderHooks(scene).push(boost);

	let detached = false;
	return () => {
		if (detached) return;
		detached = true;
		detachLibrary();
		removeHook(beforeRenderHooks(scene), snapshot);
		removeHook(beforeRenderHooks(scene), boost);
		if (addedTabIndex) canvas.removeAttribute("tabindex");
	};
}
