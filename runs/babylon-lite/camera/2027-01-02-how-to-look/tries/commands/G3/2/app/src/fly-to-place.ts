import { flyGeospatialCameraToAsync } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";

export interface Place { yaw: number; pitch: number; radius: number; center: { x: number; y: number; z: number } }

// flyGeospatialCameraToAsync resolves with no value both when a flight completes and when
// it is stopped early, so the outcome has to be read from the library's internals. This is
// pinned to @babylonjs/lite 1.39.0:
//   - camera._cancelFly is the running flight's finish(). User input and any later flight call
//     it to stop the current flight.
//   - the flight's driver is pushed onto scene._beforeRender and removed by finish(), whether the
//     flight completed or was stopped.
// Completion does not go through _cancelFly, so a call to _cancelFly counts as a stop only while
// the driver is still registered.
interface CameraFlightInternals {
	_cancelFly?: () => void;
}
interface SceneRenderLoopInternals {
	_beforeRender: Array<(deltaMs: number) => void>;
}

/**
 * Fly the camera to `place` over about `durationMs`, driven by the scene's render loop.
 * Resolves `true` if the flight completed (the camera arrived at `place`) and `false` if it was
 * stopped before that, by user input or by another flight. Never rejects.
 */
export function flyToPlace(camera: GeospatialCamera, scene: SceneContext, place: Place, durationMs: number): Promise<boolean> {
	const cam = camera as unknown as CameraFlightInternals;
	const loop = (scene as unknown as SceneRenderLoopInternals)._beforeRender;

	let flight: Promise<void>;
	try {
		flight = flyGeospatialCameraToAsync(camera, scene, {
			yaw: place.yaw,
			pitch: place.pitch,
			radius: place.radius,
			center: { x: place.center.x, y: place.center.y, z: place.center.z },
			durationMs,
		});
	} catch {
		return Promise.resolve(false);
	}

	// The flight has just been started, so its driver is the last entry in the render loop and its
	// finish() is the camera's _cancelFly.
	const driver = loop[loop.length - 1];
	const finish = cam._cancelFly;
	let stopped = false;

	const stop = (): void => {
		if (loop.includes(driver)) stopped = true;
		finish?.();
	};
	cam._cancelFly = stop;

	return flight.then(
		() => {
			if (cam._cancelFly === stop) cam._cancelFly = undefined;
			return !stopped;
		},
		() => false,
	);
}
