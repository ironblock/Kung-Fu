import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Listener = (e: unknown) => void;

function fakeCanvas() {
	const listeners = new Map<string, Set<Listener>>();
	const canvas = {
		tabIndex: -1,
		hasAttribute: () => false,
		addEventListener(type: string, fn: Listener) {
			if (!listeners.has(type)) listeners.set(type, new Set());
			listeners.get(type)!.add(fn);
		},
		removeEventListener(type: string, fn: Listener) {
			listeners.get(type)?.delete(fn);
		},
		setPointerCapture() {},
		releasePointerCapture() {},
		dispatch(type: string, e: object) {
			for (const fn of listeners.get(type) ?? []) fn(e);
		},
		listenerCount() {
			let n = 0;
			for (const set of listeners.values()) n += set.size;
			return n;
		},
	};
	return canvas;
}

type FakeCanvas = ReturnType<typeof fakeCanvas>;

function fakeScene() {
	return { _beforeRender: [] as Array<(dt: number) => void> } as unknown as SceneContext;
}

function runFrames(scene: SceneContext, frames: number, dt = 16) {
	const hooks = (scene as unknown as { _beforeRender: Array<(dt: number) => void> })._beforeRender;
	for (let i = 0; i < frames; i++) {
		for (const cb of hooks) cb(dt);
	}
}

function internals(cam: FreeCamera) {
	return cam as unknown as { _yaw: number; _pitch: number };
}

function newCamera() {
	return createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
}

/** Hold a key for `holdFrames`, then keep running until the camera comes to rest. */
function moveWithKey(attach: (cam: FreeCamera, canvas: FakeCanvas, scene: SceneContext) => unknown, code: string) {
	const cam = newCamera();
	const canvas = fakeCanvas();
	const scene = fakeScene();
	attach(cam, canvas, scene);
	const start = { x: cam.position.x, y: cam.position.y, z: cam.position.z };
	canvas.dispatch("keydown", { code });
	runFrames(scene, 30);
	canvas.dispatch("keyup", { code });
	runFrames(scene, 300);
	return {
		x: cam.position.x - start.x,
		y: cam.position.y - start.y,
		z: cam.position.z - start.z,
	};
}

describe("attachBigWorldFly", () => {
	const keys = [
		"KeyW",
		"KeyS",
		"KeyA",
		"KeyD",
		"ArrowUp",
		"ArrowDown",
		"ArrowLeft",
		"ArrowRight",
		"Space",
		"PageUp",
		"ShiftLeft",
		"ShiftRight",
		"PageDown",
	];

	for (const code of keys) {
		it(`moves exactly 20x the library's distance for ${code}`, () => {
			const reference = moveWithKey((c, cv, s) => attachFreeControl(c, cv as unknown as HTMLCanvasElement, s), code);
			const fast = moveWithKey((c, cv, s) => attachBigWorldFly(c, cv as unknown as HTMLCanvasElement, s), code);
			const moved = Math.hypot(reference.x, reference.y, reference.z);
			expect(moved).toBeGreaterThan(0);
			expect(fast.x).toBeCloseTo(20 * reference.x, 9);
			expect(fast.y).toBeCloseTo(20 * reference.y, 9);
			expect(fast.z).toBeCloseTo(20 * reference.z, 9);
		});
	}

	it("keeps the library's mouse look exactly, and the target on the same view direction", () => {
		const drag = (attach: (c: FreeCamera, cv: FakeCanvas, s: SceneContext) => unknown) => {
			const cam = newCamera();
			const canvas = fakeCanvas();
			const scene = fakeScene();
			attach(cam, canvas, scene);
			canvas.dispatch("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
			canvas.dispatch("pointermove", { clientX: 260, clientY: 190 });
			canvas.dispatch("pointermove", { clientX: 400, clientY: 40 });
			canvas.dispatch("pointerup", { pointerId: 1 });
			runFrames(scene, 400);
			return cam;
		};
		const ref = drag((c, cv, s) => attachFreeControl(c, cv as unknown as HTMLCanvasElement, s));
		const mine = drag((c, cv, s) => attachBigWorldFly(c, cv as unknown as HTMLCanvasElement, s));
		expect(internals(mine)._yaw).toBe(internals(ref)._yaw);
		expect(internals(mine)._pitch).toBe(internals(ref)._pitch);
		expect(mine.position.x).toBe(ref.position.x);
		expect(mine.position.y).toBe(ref.position.y);
		expect(mine.position.z).toBe(ref.position.z);
		expect(mine.target.x).toBe(ref.target.x);
		expect(mine.target.y).toBe(ref.target.y);
		expect(mine.target.z).toBe(ref.target.z);
	});

	it("removes its canvas listeners and frame hooks on cleanup", () => {
		const cam = newCamera();
		const canvas = fakeCanvas();
		const scene = fakeScene();
		const hooksBefore = (scene as unknown as { _beforeRender: unknown[] })._beforeRender.length;
		const cleanup = attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, scene);
		expect(canvas.listenerCount()).toBeGreaterThan(0);
		cleanup();
		expect(canvas.listenerCount()).toBe(0);
		expect((scene as unknown as { _beforeRender: unknown[] })._beforeRender.length).toBe(hooksBefore);
	});
});
