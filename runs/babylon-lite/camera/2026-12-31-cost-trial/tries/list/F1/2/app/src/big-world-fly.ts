import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** How much farther each movement key carries the camera than the library's default does. */
const MOVE_MULTIPLIER = 20;

type FrameHook = (deltaMs: number) => void;

/**
 * The per-frame hook list that the library's own controls use. It is not in the public typings,
 * so it is reached through this cast. `onBeforeRender` cannot be used here because it prepends,
 * and the hooks below have to run on either side of the library's movement step.
 */
function frameHooks(scene: SceneContext): FrameHook[] {
	return (scene as unknown as { _beforeRender: FrameHook[] })._beforeRender;
}

function removeHook(hooks: FrameHook[], hook: FrameHook): void {
	const idx = hooks.indexOf(hook);
	if (idx >= 0) hooks.splice(idx, 1);
}

/**
 * Attach the library's keyboard and mouse fly controls to `camera`, with every movement key
 * moving the camera MOVE_MULTIPLIER times as far per frame.
 *
 * The library's movement is not scaled by changing `camera.speed`, because its rotation cutoff
 * also reads `speed`, and that would change mouse look. Instead, the library moves the camera
 * as usual, and each frame this function adds the extra (MOVE_MULTIPLIER - 1) times that
 * frame's displacement to position and target. Mouse look is the library's own code, untouched.
 *
 * Returns a cleanup function that removes the library's listeners and frame hook, and our own
 * frame hooks.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	const hooks = frameHooks(scene);
	// The library sets tabIndex on the canvas when it has none; remember so cleanup can undo it.
	const addedTabIndex = !canvas.hasAttribute("tabindex");

	let startX = 0;
	let startY = 0;
	let startZ = 0;

	// Registered before the library's hook, so it runs just before the library moves the camera.
	const beforeMove: FrameHook = () => {
		startX = camera.position.x;
		startY = camera.position.y;
		startZ = camera.position.z;
	};

	// Registered after the library's hook, so it sees how far the library moved the camera this frame.
	const afterMove: FrameHook = () => {
		const mx = camera.position.x - startX;
		const my = camera.position.y - startY;
		const mz = camera.position.z - startZ;
		if (mx === 0 && my === 0 && mz === 0) return;
		const extra = MOVE_MULTIPLIER - 1;
		const ex = mx * extra;
		const ey = my * extra;
		const ez = mz * extra;
		camera.position.x += ex;
		camera.position.y += ey;
		camera.position.z += ez;
		// Keep the view direction: the target moves by the same amount as the position.
		camera.target.x += ex;
		camera.target.y += ey;
		camera.target.z += ez;
	};

	hooks.push(beforeMove);
	const detachLibrary = attachFreeControl(camera, canvas, scene);
	hooks.push(afterMove);

	return () => {
		detachLibrary();
		removeHook(hooks, beforeMove);
		removeHook(hooks, afterMove);
		if (addedTabIndex && canvas.getAttribute("tabindex") === "0") canvas.removeAttribute("tabindex");
	};
}
