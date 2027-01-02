import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Listener = (event: any) => void;

/** Minimal canvas stand-in that records listeners so the test can dispatch events and count them. */
function fakeCanvas() {
	const listeners = new Map<string, Set<Listener>>();
	const canvas = {
		tabIndex: -1,
		hasAttribute: () => false,
		setPointerCapture: () => {},
		releasePointerCapture: () => {},
		addEventListener(type: string, fn: Listener) {
			if (!listeners.has(type)) listeners.set(type, new Set());
			listeners.get(type)!.add(fn);
		},
		removeEventListener(type: string, fn: Listener) {
			listeners.get(type)?.delete(fn);
		},
		dispatch(type: string, event: Record<string, unknown>) {
			for (const fn of [...(listeners.get(type) ?? [])]) fn({ preventDefault() {}, ...event });
		},
		count() {
			let n = 0;
			for (const set of listeners.values()) n += set.size;
			return n;
		},
	};
	return canvas;
}

function fakeScene() {
	return { _beforeRender: [] as Array<(dt: number) => void> };
}

/** Runs a frame: calls every registered before-render hook once with the given delta. */
function frame(scene: { _beforeRender: Array<(dt: number) => void> }, deltaMs: number) {
	for (const cb of [...scene._beforeRender]) cb(deltaMs);
}

type Attach = (camera: FreeCamera, canvas: any, scene: any) => () => void;

/** Builds a fresh camera + controller pair, with the same starting pose for both sides. */
function setup(attach: Attach) {
	const camera = createFreeCamera({ x: 10, y: 5, z: -20 } as any, { x: 10, y: 5, z: 0 } as any);
	const canvas = fakeCanvas();
	const scene = fakeScene();
	const detach = attach(camera, canvas, scene as unknown as SceneContext);
	return { camera, canvas, scene, detach };
}

const libraryAttach: Attach = (camera, canvas, scene) => attachFreeControl(camera, canvas, scene);
const flyAttach: Attach = (camera, canvas, scene) => attachBigWorldFly(camera, canvas, scene);

function pose(camera: FreeCamera) {
	const c = camera as unknown as { _yaw: number; _pitch: number };
	return {
		x: camera.position.x,
		y: camera.position.y,
		z: camera.position.z,
		yaw: c._yaw,
		pitch: c._pitch,
	};
}

/** Holds the given keys for `frames` frames, releases them, then runs until the camera is at rest. */
function runKeys(rig: ReturnType<typeof setup>, codes: string[], frames: number) {
	for (const code of codes) rig.canvas.dispatch("keydown", { code });
	for (let i = 0; i < frames; i++) frame(rig.scene, 16);
	for (const code of codes) rig.canvas.dispatch("keyup", { code });
	for (let i = 0; i < 600; i++) frame(rig.scene, 16);
}

function drag(rig: ReturnType<typeof setup>, dx: number, dy: number, steps: number) {
	rig.canvas.dispatch("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
	for (let i = 1; i <= steps; i++) {
		rig.canvas.dispatch("pointermove", {
			pointerId: 1,
			clientX: 100 + (dx * i) / steps,
			clientY: 100 + (dy * i) / steps,
		});
		frame(rig.scene, 16);
	}
	rig.canvas.dispatch("pointerup", { pointerId: 1 });
	for (let i = 0; i < 600; i++) frame(rig.scene, 16);
}

describe("attachBigWorldFly", () => {
	const movementCases: Array<[string, string[]]> = [
		["KeyW", ["KeyW"]],
		["KeyS", ["KeyS"]],
		["KeyA", ["KeyA"]],
		["KeyD", ["KeyD"]],
		["ArrowUp", ["ArrowUp"]],
		["ArrowDown", ["ArrowDown"]],
		["ArrowLeft", ["ArrowLeft"]],
		["ArrowRight", ["ArrowRight"]],
		["Space", ["Space"]],
		["PageUp", ["PageUp"]],
		["ShiftLeft", ["ShiftLeft"]],
		["ShiftRight", ["ShiftRight"]],
		["PageDown", ["PageDown"]],
		["diagonal W+D", ["KeyW", "KeyD"]],
	];

	for (const [name, codes] of movementCases) {
		it(`moves exactly 20x the library default for ${name}`, () => {
			const lib = setup(libraryAttach);
			const fly = setup(flyAttach);
			const start = pose(lib.camera);
			runKeys(lib, codes, 40);
			runKeys(fly, codes, 40);
			const a = pose(lib.camera);
			const b = pose(fly.camera);
			const libDelta = { x: a.x - start.x, y: a.y - start.y, z: a.z - start.z };
			const flyDelta = { x: b.x - start.x, y: b.y - start.y, z: b.z - start.z };
			const moved = Math.hypot(libDelta.x, libDelta.y, libDelta.z);
			expect(moved).toBeGreaterThan(0.5);
			expect(flyDelta.x).toBeCloseTo(20 * libDelta.x, 9);
			expect(flyDelta.y).toBeCloseTo(20 * libDelta.y, 9);
			expect(flyDelta.z).toBeCloseTo(20 * libDelta.z, 9);
			lib.detach();
			fly.detach();
		});
	}

	it("moves 20x the default for a short tap, including the inertia tail", () => {
		const lib = setup(libraryAttach);
		const fly = setup(flyAttach);
		const start = pose(lib.camera);
		// A single-frame tap, so nearly all the travel comes from the inertia tail.
		runKeys(lib, ["KeyW"], 1);
		runKeys(fly, ["KeyW"], 1);
		const a = pose(lib.camera);
		const b = pose(fly.camera);
		expect(b.z - start.z).toBeCloseTo(20 * (a.z - start.z), 9);
		lib.detach();
		fly.detach();
	});

	it("keeps mouse look identical to the library default at rest", () => {
		const lib = setup(libraryAttach);
		const fly = setup(flyAttach);
		drag(lib, 180, -60, 30);
		drag(fly, 180, -60, 30);
		const a = pose(lib.camera);
		const b = pose(fly.camera);
		expect(b.yaw).toBeCloseTo(a.yaw, 12);
		expect(b.pitch).toBeCloseTo(a.pitch, 12);
		expect(b.x).toBeCloseTo(a.x, 12);
		expect(b.y).toBeCloseTo(a.y, 12);
		expect(b.z).toBeCloseTo(a.z, 12);
		expect(a.yaw).not.toBeCloseTo(0, 3);
		lib.detach();
		fly.detach();
	});

	it("removes every listener and per-frame hook on detach", () => {
		const canvas = fakeCanvas();
		const scene = fakeScene();
		const camera = createFreeCamera({ x: 0, y: 0, z: 0 } as any, { x: 0, y: 0, z: 1 } as any);
		const detach = attachBigWorldFly(camera, canvas as any, scene as unknown as SceneContext);
		expect(canvas.count()).toBe(6);
		expect(scene._beforeRender.length).toBe(1);
		detach();
		expect(canvas.count()).toBe(0);
		expect(scene._beforeRender.length).toBe(0);
		// Key presses after detach must not move the camera.
		canvas.dispatch("keydown", { code: "KeyW" });
		frame(scene, 16);
		expect(camera.position.z).toBe(0);
	});
});
