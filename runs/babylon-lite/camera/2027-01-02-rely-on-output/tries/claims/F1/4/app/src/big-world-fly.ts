import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** Multiplier applied to every keyboard movement key (WASD, arrows, rise/sink keys). */
const MOVE_SCALE = 20;

/**
 * Handedness of the library build this app resolves. `@babylonjs/lite` under its default
 * condition is left-handed; the library's internal `_rightHanded` flag is not exported, so it
 * is mirrored here with the same sign convention the library's own free-camera controls use.
 */
const RIGHT_HANDED = false;

/** The library keeps yaw/pitch as internal fields on the camera; they are not in its typings. */
type FlyCamera = FreeCamera & { _yaw: number; _pitch: number };

/** Per-frame hook list the library's render loop walks. Not in the public typings. */
type BeforeRenderHost = { _beforeRender: Array<(deltaMs: number) => void> };

/**
 * Attach the library's keyboard + mouse free-camera controls to `canvas`, with every movement
 * key moving the camera {@link MOVE_SCALE} times as far as the library's default controls do.
 *
 * Mouse look is a line-for-line copy of the library's `attachFreeControl`: it does not depend on
 * `camera.speed` being scaled, so the stop threshold for turning is the library's own.
 * Returns a cleanup function that removes the canvas listeners and the per-frame hook.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	const cam = camera as FlyCamera;
	const hooks = (scene as unknown as BeforeRenderHost)._beforeRender;

	// Movement velocities (units per frame) and turn velocities (mouse pixels / sensitivity).
	let cdX = 0, cdY = 0, cdZ = 0;
	let crX = 0, crY = 0;
	let isDragging = false;
	let lastPX = 0;
	let lastPY = 0;
	const keys = new Set<string>();

	function onPointerDown(e: PointerEvent) {
		if (e.button === 0 || e.button === 1 || e.button === 2) {
			canvas.setPointerCapture(e.pointerId);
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
		crY += dx / cam.angularSensitivity;
		crX += dy / cam.angularSensitivity;
	}

	function onPointerUp(e: PointerEvent) {
		canvas.releasePointerCapture(e.pointerId);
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
		// Same per-frame step as the library, times MOVE_SCALE.
		const moveSpeed = MOVE_SCALE * cam.speed * Math.sqrt(dt * dt / 1e5);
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
			cam.position.x += sinY * cosP * cdZ + cosY * (RIGHT_HANDED ? -cdX : cdX);
			cam.position.y += sinP * cdZ + cdY;
			cam.position.z += cosY * cosP * cdZ - sinY * (RIGHT_HANDED ? -cdX : cdX);
		}

		if (hasMovement || hasRotation) {
			const cosY = Math.cos(cam._yaw);
			const sinY = Math.sin(cam._yaw);
			const cosP = Math.cos(cam._pitch);
			cam.target.set(
				cam.position.x + sinY * cosP,
				cam.position.y + Math.sin(cam._pitch),
				cam.position.z + cosY * cosP,
			);
		}

		const inertia = cam.inertia;
		// Movement is scaled by MOVE_SCALE, so its stop threshold is scaled too; this keeps the
		// whole movement (including the decay tail) exactly MOVE_SCALE times the library's.
		// The turn threshold is left at the library's camera.speed * 0.001.
		const moveEpsilon = MOVE_SCALE * cam.speed * 0.001;
		const rotEpsilon = cam.speed * 0.001;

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
	if (!canvas.hasAttribute("tabindex")) canvas.tabIndex = 0;

	return () => {
		const idx = hooks.indexOf(update);
		if (idx >= 0) hooks.splice(idx, 1);
		canvas.removeEventListener("pointerdown", onPointerDown);
		canvas.removeEventListener("pointermove", onPointerMove);
		canvas.removeEventListener("pointerup", onPointerUp);
		canvas.removeEventListener("contextmenu", onContextMenu);
		canvas.removeEventListener("keydown", onKeyDown);
		canvas.removeEventListener("keyup", onKeyUp);
	};
}
