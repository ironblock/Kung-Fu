import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/**
 * Fly controls for a FreeCamera on a big world.
 *
 * This is the library's `attachFreeControl` (Babylon Lite 1.39.0, lib/camera/free-camera-controls.js)
 * with one change: every movement key moves the camera MOVE_SCALE times as far. The library function
 * cannot be used as-is because its movement speed and its movement stop threshold both come from
 * `camera.speed`, and its look stop threshold also does. Scaling the speed would change mouse look,
 * so the update is reproduced here. Mouse look and its stop threshold are copied unchanged.
 *
 * The movement stop threshold is scaled together with the movement, so the whole movement trajectory
 * (held phase and coast after release) is exactly MOVE_SCALE times the library's.
 */

/** Movement multiplier applied to W/A/S/D, the arrows, Space/PageUp and Shift/PageDown. */
const MOVE_SCALE = 20;

/**
 * Handedness of the library build this app resolves. The library's default build is left-handed
 * (`_rightHanded === null`), and `_rightHanded` is not exported from the package, so it is fixed here.
 * The library's right-handed build (`babylon-lite-rh` condition) would need this set to true.
 */
const RIGHT_HANDED = false;

/** Library-internal yaw/pitch, read and written by the library's own controls. */
type FreeCameraInternals = FreeCamera & { _yaw: number; _pitch: number };

/** Library-internal per-frame hook list (the type does not declare it). */
type BeforeRenderHost = { _beforeRender: Array<(deltaMs: number) => void> };

export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	const cam = camera as FreeCameraInternals;
	const hooks = (scene as unknown as BeforeRenderHost)._beforeRender;

	// Same state as the library's attachFreeControl.
	let cdX = 0;
	let cdY = 0;
	let cdZ = 0;
	let crX = 0;
	let crY = 0;
	let isDragging = false;
	let activePointerId: number | null = null;
	let lastPX = 0;
	let lastPY = 0;
	const keys = new Set<string>();

	function onPointerDown(e: PointerEvent) {
		if (e.button === 0 || e.button === 1 || e.button === 2) {
			canvas.setPointerCapture(e.pointerId);
			activePointerId = e.pointerId;
			isDragging = true;
			lastPX = e.clientX;
			lastPY = e.clientY;
		}
	}

	function onPointerMove(e: PointerEvent) {
		if (!isDragging) return;
		const dx = e.clientX - lastPX;
		const dy = e.clientY - lastPY;
		lastPX = e.clientX;
		lastPY = e.clientY;
		crY += dx / camera.angularSensitivity;
		crX += dy / camera.angularSensitivity;
	}

	function onPointerUp(e: PointerEvent) {
		canvas.releasePointerCapture(e.pointerId);
		activePointerId = null;
		isDragging = false;
	}

	function onContextMenu(e: Event) {
		e.preventDefault();
	}

	function onKeyDown(e: KeyboardEvent) {
		keys.add(e.code);
	}

	function onKeyUp(e: KeyboardEvent) {
		keys.delete(e.code);
	}

	function update(deltaMs: number) {
		const dt = Math.max(deltaMs, 1);
		const moveSpeed = MOVE_SCALE * camera.speed * Math.sqrt((dt * dt) / 1e5);

		if (keys.has("KeyW") || keys.has("ArrowUp")) cdZ += moveSpeed;
		if (keys.has("KeyS") || keys.has("ArrowDown")) cdZ -= moveSpeed;
		if (keys.has("KeyA") || keys.has("ArrowLeft")) cdX -= moveSpeed;
		if (keys.has("KeyD") || keys.has("ArrowRight")) cdX += moveSpeed;
		if (keys.has("Space") || keys.has("PageUp")) cdY += moveSpeed;
		if (keys.has("ShiftLeft") || keys.has("ShiftRight") || keys.has("PageDown")) cdY -= moveSpeed;

		const hasMovement = cdX !== 0 || cdY !== 0 || cdZ !== 0;
		const hasRotation = crX !== 0 || crY !== 0;

		if (hasRotation) {
			cam._yaw += RIGHT_HANDED ? -crY : crY;
			cam._pitch -= crX;
			const maxPitch = Math.PI / 2 - 0.01;
			cam._pitch = Math.max(-maxPitch, Math.min(maxPitch, cam._pitch));
		}

		if (hasMovement) {
			const cosY = Math.cos(cam._yaw);
			const sinY = Math.sin(cam._yaw);
			const cosP = Math.cos(cam._pitch);
			const sinP = Math.sin(cam._pitch);
			camera.position.x += sinY * cosP * cdZ + cosY * (RIGHT_HANDED ? -cdX : cdX);
			camera.position.y += sinP * cdZ + cdY;
			camera.position.z += cosY * cosP * cdZ - sinY * (RIGHT_HANDED ? -cdX : cdX);
		}

		if (hasMovement || hasRotation) {
			const cosY = Math.cos(cam._yaw);
			const sinY = Math.sin(cam._yaw);
			const cosP = Math.cos(cam._pitch);
			camera.target.set(
				camera.position.x + sinY * cosP,
				camera.position.y + Math.sin(cam._pitch),
				camera.position.z + cosY * cosP,
			);
		}

		const inertia = camera.inertia;
		const moveEpsilon = MOVE_SCALE * camera.speed * 0.001;
		const rotEpsilon = camera.speed * 0.001;

		cdX *= inertia;
		cdY *= inertia;
		cdZ *= inertia;
		crX *= inertia;
		crY *= inertia;

		if (Math.abs(cdX) < moveEpsilon) cdX = 0;
		if (Math.abs(cdY) < moveEpsilon) cdY = 0;
		if (Math.abs(cdZ) < moveEpsilon) cdZ = 0;
		if (Math.abs(crX) < rotEpsilon) crX = 0;
		if (Math.abs(crY) < rotEpsilon) crY = 0;
	}

	hooks.push(update);
	canvas.addEventListener("pointerdown", onPointerDown);
	canvas.addEventListener("pointermove", onPointerMove);
	canvas.addEventListener("pointerup", onPointerUp);
	canvas.addEventListener("contextmenu", onContextMenu);
	canvas.addEventListener("keydown", onKeyDown);
	canvas.addEventListener("keyup", onKeyUp);

	// Keys only reach the canvas while it has focus, so it needs a tabindex. Remember whether we added it.
	const addedTabIndex = !canvas.hasAttribute("tabindex");
	if (addedTabIndex) canvas.tabIndex = 0;

	let detached = false;
	return () => {
		if (detached) return;
		detached = true;

		const index = hooks.indexOf(update);
		if (index >= 0) hooks.splice(index, 1);

		canvas.removeEventListener("pointerdown", onPointerDown);
		canvas.removeEventListener("pointermove", onPointerMove);
		canvas.removeEventListener("pointerup", onPointerUp);
		canvas.removeEventListener("contextmenu", onContextMenu);
		canvas.removeEventListener("keydown", onKeyDown);
		canvas.removeEventListener("keyup", onKeyUp);

		if (activePointerId !== null && canvas.hasPointerCapture(activePointerId)) {
			canvas.releasePointerCapture(activePointerId);
		}
		activePointerId = null;
		isDragging = false;
		keys.clear();

		if (addedTabIndex && canvas.getAttribute("tabindex") === "0") canvas.removeAttribute("tabindex");
	};
}
