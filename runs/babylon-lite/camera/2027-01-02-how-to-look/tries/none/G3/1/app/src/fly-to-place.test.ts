import { describe, expect, it } from "vitest";
import { createGeospatialCamera, flyGeospatialCameraToAsync, setGeospatialOrientation } from "@babylonjs/lite";
import type { GeospatialCamera, SceneContext } from "@babylonjs/lite";
import { flyToPlace, type Place } from "./fly-to-place";

const R = 6_371_000;

type Hook = (deltaMs: number) => void;

/** Minimal stand-in for the scene: the library only touches `_beforeRender`. */
function makeScene() {
	const hooks: Hook[] = [];
	return { hooks, scene: { _beforeRender: hooks } as unknown as SceneContext };
}

/** Run one frame the same way the engine does: `for (const n of scene._beforeRender) n(dt)`. */
function frame(hooks: Hook[], dt = 16) {
	for (const h of hooks) h(dt);
}

function makeCamera(): GeospatialCamera {
	const camera = createGeospatialCamera({ planetRadius: R });
	setGeospatialOrientation(camera, { yaw: 0, pitch: 0.3, radius: 5_000_000, center: { x: R, y: 0, z: 0 } });
	return camera;
}

const placeA: Place = { yaw: 0.5, pitch: 0.8, radius: 1_000_000, center: { x: 0, y: R * 0.6, z: R * 0.8 } };
const placeB: Place = { yaw: -1.2, pitch: 0.4, radius: 2_000_000, center: { x: R * 0.7, y: R * 0.7, z: 0 } };

describe("flyToPlace", () => {
	it("resolves true and leaves the camera at the place once the flight completes", async () => {
		const camera = makeCamera();
		const { hooks, scene } = makeScene();
		const p = flyToPlace(camera, scene, placeA, 1000);
		for (let i = 0; i < 100; i++) frame(hooks);
		expect(await p).toBe(true);
		expect(camera.radius).toBeCloseTo(placeA.radius, 3);
		expect(camera.yaw).toBeCloseTo(placeA.yaw, 9);
		expect(camera.pitch).toBeCloseTo(placeA.pitch, 9);
		expect(hooks.length).toBe(0);
	});

	it("does not settle before the flight is over", async () => {
		const camera = makeCamera();
		const { hooks, scene } = makeScene();
		let settled = false;
		const p = flyToPlace(camera, scene, placeA, 1000);
		void p.then(() => { settled = true; });
		frame(hooks);
		await Promise.resolve();
		expect(settled).toBe(false);
		for (let i = 0; i < 100; i++) frame(hooks);
		expect(await p).toBe(true);
	});

	it("resolves false when another fly-to from flyToPlace starts", async () => {
		const camera = makeCamera();
		const { hooks, scene } = makeScene();
		const first = flyToPlace(camera, scene, placeA, 1000);
		for (let i = 0; i < 10; i++) frame(hooks);
		const second = flyToPlace(camera, scene, placeB, 500);
		for (let i = 0; i < 100; i++) frame(hooks);
		expect(await first).toBe(false);
		expect(await second).toBe(true);
	});

	it("resolves false when a direct flyGeospatialCameraToAsync call starts", async () => {
		const camera = makeCamera();
		const { hooks, scene } = makeScene();
		const first = flyToPlace(camera, scene, placeA, 1000);
		for (let i = 0; i < 10; i++) frame(hooks);
		const other = flyGeospatialCameraToAsync(camera, scene, { yaw: placeB.yaw, pitch: placeB.pitch, radius: placeB.radius, center: placeB.center, durationMs: 300 });
		for (let i = 0; i < 100; i++) frame(hooks);
		expect(await first).toBe(false);
		await other;
	});

	it("resolves false when the flight is cancelled by user input", async () => {
		const camera = makeCamera();
		const { hooks, scene } = makeScene();
		const p = flyToPlace(camera, scene, placeA, 1000);
		for (let i = 0; i < 10; i++) frame(hooks);
		// User input cancels through the library's internal hook.
		(camera as unknown as { _cancelFly?: () => void })._cancelFly?.();
		for (let i = 0; i < 100; i++) frame(hooks);
		expect(await p).toBe(false);
	});

	it("resolves true immediately when the camera is already at the place", async () => {
		const camera = makeCamera();
		const { hooks, scene } = makeScene();
		setGeospatialOrientation(camera, { yaw: placeA.yaw, pitch: placeA.pitch, radius: placeA.radius, center: placeA.center });
		const p = flyToPlace(camera, scene, placeA, 1000);
		frame(hooks);
		expect(await p).toBe(true);
	});

	it("treats yaw that differs only by a full turn as the same place", async () => {
		const camera = makeCamera();
		const { hooks, scene } = makeScene();
		const wrapped: Place = { ...placeA, yaw: placeA.yaw + Math.PI * 2 };
		const p = flyToPlace(camera, scene, wrapped, 200);
		for (let i = 0; i < 50; i++) frame(hooks);
		expect(await p).toBe(true);
	});

	it("settles with false and does not reject for an invalid place", async () => {
		const camera = makeCamera();
		const { hooks, scene } = makeScene();
		const bad: Place = { ...placeA, yaw: Number.NaN };
		const p = flyToPlace(camera, scene, bad, 200);
		for (let i = 0; i < 50; i++) frame(hooks);
		expect(await p).toBe(false);
	});

	it("still settles for a non-finite duration", async () => {
		const camera = makeCamera();
		const { hooks, scene } = makeScene();
		const p = flyToPlace(camera, scene, placeA, Number.POSITIVE_INFINITY);
		frame(hooks);
		expect(await p).toBe(true);
	});
});
