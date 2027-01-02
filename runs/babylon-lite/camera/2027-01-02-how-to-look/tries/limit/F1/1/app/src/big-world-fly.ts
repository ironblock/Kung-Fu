import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/**
 * Fly controls for a FreeCamera in a very large world.
 *
 * This is the library's default `attachFreeControl` behaviour with one change: every movement
 * displacement (W/A/S/D, arrows, rise and sink keys) is multiplied by {@link MOVE_MULTIPLIER}.
 *
 * Only the position write is scaled. The velocity state, the inertia decay, the epsilon cut-offs and
 * the mouse-look path are the same code as the library's default, so:
 *  - a key held for N frames moves the camera exactly 20x as far as the default controls would;
 *  - the inertia tail after release is also exactly 20x, with no change to where it stops;
 *  - mouse drags turn the camera by the same total amount as the default controls.
 *
 * Mirrored from the library's `free-camera-controls` module. The app resolves the library's default
 * (left-handed) build, where the library's handedness flag is `null`, so the sign conventions below
 * are the left-handed ones.
 */

/** Movement multiplier applied to every key-driven displacement. */
const MOVE_MULTIPLIER = 20;

/** Yaw and pitch are stored as accessors on the FreeCamera object at runtime but are not typed. */
interface CameraAngles {
	_yaw: number;
	_pitch: number;
}

/** `_beforeRender` is the engine's per-frame hook list; it is not in the public scene type. */
interface BeforeRenderHost {
	_beforeRender: Array<(deltaMs: number) => void>;
}

export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	const angles = camera as unknown as CameraAngles;
	const hooks = scene as unknown as BeforeRenderHost;

	// Pending movement and rotation, in the same units as the library's default controls.
	let directionX = 0;
	let directionY = 0;
	let directionZ = 0;
	let rotationX = 0;
	let rotationY = 0;

	let isDragging = false;
	let lastPointerX = 0;
	let lastPointerY = 0;

	const keys = new Set<string>();

	function onPointerDown(event: PointerEvent): void {
		if (event.button === 0 || event.button === 1 || event.button === 2) {
			canvas.setPointerCapture(event.pointerId);
			isDragging = true;
			lastPointerX = event.clientX;
			lastPointerY = event.clientY;
		}
	}

	function onPointerMove(event: PointerEvent): void {
		if (!isDragging) return;
		const deltaX = event.clientX - lastPointerX;
		const deltaY = event.clientY - lastPointerY;
		lastPointerX = event.clientX;
		lastPointerY = event.clientY;
		rotationY += deltaX / camera.angularSensitivity;
		rotationX += deltaY / camera.angularSensitivity;
	}

	function onPointerUp(event: PointerEvent): void {
		canvas.releasePointerCapture(event.pointerId);
		isDragging = false;
	}

	function onContextMenu(event: Event): void {
		event.preventDefault();
	}

	function onKeyDown(event: KeyboardEvent): void {
		keys.add(event.code);
	}

	function onKeyUp(event: KeyboardEvent): void {
		keys.delete(event.code);
	}

	function update(deltaMs: number): void {
		const dt = Math.max(deltaMs, 1);
		const moveSpeed = camera.speed * Math.sqrt((dt * dt) / 1e5);

		if (keys.has("KeyW") || keys.has("ArrowUp")) directionZ += moveSpeed;
		if (keys.has("KeyS") || keys.has("ArrowDown")) directionZ -= moveSpeed;
		if (keys.has("KeyA") || keys.has("ArrowLeft")) directionX -= moveSpeed;
		if (keys.has("KeyD") || keys.has("ArrowRight")) directionX += moveSpeed;
		if (keys.has("Space") || keys.has("PageUp")) directionY += moveSpeed;
		if (keys.has("ShiftLeft") || keys.has("ShiftRight") || keys.has("PageDown")) directionY -= moveSpeed;

		const hasMovement = directionX !== 0 || directionY !== 0 || directionZ !== 0;
		const hasRotation = rotationX !== 0 || rotationY !== 0;

		if (hasRotation) {
			// Left-handed build: yaw adds the drag delta directly.
			angles._yaw += rotationY;
			angles._pitch -= rotationX;
			const maxPitch = Math.PI / 2 - 0.01;
			angles._pitch = Math.max(-maxPitch, Math.min(maxPitch, angles._pitch));
		}

		if (hasMovement) {
			const cosYaw = Math.cos(angles._yaw);
			const sinYaw = Math.sin(angles._yaw);
			const cosPitch = Math.cos(angles._pitch);
			const sinPitch = Math.sin(angles._pitch);
			// Same displacement as the library's default, scaled by the multiplier.
			const dx = sinYaw * cosPitch * directionZ + cosYaw * directionX;
			const dy = sinPitch * directionZ + directionY;
			const dz = cosYaw * cosPitch * directionZ - sinYaw * directionX;
			camera.position.x += MOVE_MULTIPLIER * dx;
			camera.position.y += MOVE_MULTIPLIER * dy;
			camera.position.z += MOVE_MULTIPLIER * dz;
		}

		if (hasMovement || hasRotation) {
			const cosYaw = Math.cos(angles._yaw);
			const sinYaw = Math.sin(angles._yaw);
			const cosPitch = Math.cos(angles._pitch);
			camera.target.set(
				camera.position.x + sinYaw * cosPitch,
				camera.position.y + Math.sin(angles._pitch),
				camera.position.z + cosYaw * cosPitch,
			);
		}

		// Inertia and epsilon cut-offs use the library's default units, so they are unchanged.
		const inertia = camera.inertia;
		const moveEpsilon = camera.speed * 0.001;
		const rotationEpsilon = camera.speed * 0.001;

		directionX *= inertia;
		directionY *= inertia;
		directionZ *= inertia;
		rotationX *= inertia;
		rotationY *= inertia;

		if (Math.abs(directionX) < moveEpsilon) directionX = 0;
		if (Math.abs(directionY) < moveEpsilon) directionY = 0;
		if (Math.abs(directionZ) < moveEpsilon) directionZ = 0;
		if (Math.abs(rotationX) < rotationEpsilon) rotationX = 0;
		if (Math.abs(rotationY) < rotationEpsilon) rotationY = 0;
	}

	hooks._beforeRender.push(update);
	canvas.addEventListener("pointerdown", onPointerDown);
	canvas.addEventListener("pointermove", onPointerMove);
	canvas.addEventListener("pointerup", onPointerUp);
	canvas.addEventListener("contextmenu", onContextMenu);
	canvas.addEventListener("keydown", onKeyDown);
	canvas.addEventListener("keyup", onKeyUp);
	if (!canvas.hasAttribute("tabindex")) canvas.tabIndex = 0;

	return () => {
		const index = hooks._beforeRender.indexOf(update);
		if (index >= 0) hooks._beforeRender.splice(index, 1);
		canvas.removeEventListener("pointerdown", onPointerDown);
		canvas.removeEventListener("pointermove", onPointerMove);
		canvas.removeEventListener("pointerup", onPointerUp);
		canvas.removeEventListener("contextmenu", onContextMenu);
		canvas.removeEventListener("keydown", onKeyDown);
		canvas.removeEventListener("keyup", onKeyUp);
	};
}
