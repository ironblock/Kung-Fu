import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** How much farther the movement keys carry the camera than the library's default controls. */
const MOVE_MULTIPLIER = 20;

/**
 * Camera fields the library's controls read and write that the public typings do not declare.
 * Look state (yaw/pitch) lives here.
 */
interface LookState {
	_yaw: number;
	_pitch: number;
}

/**
 * Attach the library's keyboard and mouse fly controls to `camera`, with every movement key
 * moving the camera `MOVE_MULTIPLIER` times as far as the default controls do.
 *
 * The library's own `attachFreeControl` does the work. It is handed an adapter in place of the
 * camera, so mouse look, pitch clamping, inertia, key handling and handedness all run through
 * the library's unchanged code. The adapter differs in two ways:
 *
 * - `speed`, `inertia` and `angularSensitivity` are read from the real camera and never
 *   changed. Look inertia cut-off is computed from `speed`, so scaling speed would alter how
 *   far a mouse drag turns. Scaling only the translation leaves the look exactly as it was.
 * - Position and target are intercepted. The library integrates movement as
 *   `position.x += delta`. The adapter reads `0` for position, so each write is the raw delta,
 *   and the setter applies `MOVE_MULTIPLIER * delta` to the real camera. The library builds
 *   `target = position + forward`, which the adapter turns into the real camera's position plus
 *   the same forward vector.
 *
 * Nothing of ours runs per frame. The library registers and removes its own beforeRender hook.
 *
 * @returns A function that removes every listener and the library's beforeRender hook.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
	const look = camera as unknown as LookState;

	const adapter = {
		position: {
			get x(): number {
				return 0;
			},
			set x(delta: number) {
				camera.position.x += MOVE_MULTIPLIER * delta;
			},
			get y(): number {
				return 0;
			},
			set y(delta: number) {
				camera.position.y += MOVE_MULTIPLIER * delta;
			},
			get z(): number {
				return 0;
			},
			set z(delta: number) {
				camera.position.z += MOVE_MULTIPLIER * delta;
			},
		},
		target: {
			set(forwardX: number, forwardY: number, forwardZ: number): void {
				camera.target.set(camera.position.x + forwardX, camera.position.y + forwardY, camera.position.z + forwardZ);
			},
		},
		get speed(): number {
			return camera.speed;
		},
		get inertia(): number {
			return camera.inertia;
		},
		get angularSensitivity(): number {
			return camera.angularSensitivity;
		},
		get _yaw(): number {
			return look._yaw;
		},
		set _yaw(value: number) {
			look._yaw = value;
		},
		get _pitch(): number {
			return look._pitch;
		},
		set _pitch(value: number) {
			look._pitch = value;
		},
	};

	return attachFreeControl(adapter as unknown as FreeCamera, canvas, scene);
}
