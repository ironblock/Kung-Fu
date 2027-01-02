import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Handler = (e: any) => void;

/** Minimal canvas double: records listeners so tests can see what is attached. */
function fakeCanvas() {
	const listeners = new Map<string, Set<Handler>>();
	const canvas = {
		addEventListener(type: string, fn: Handler) {
			if (!listeners.has(type)) listeners.set(type, new Set());
			listeners.get(type)!.add(fn);
		},
		removeEventListener(type: string, fn: Handler) {
			listeners.get(type)?.delete(fn);
		},
		setPointerCapture() {},
		releasePointerCapture() {},
	};
	const count = () => [...listeners.values()].reduce((n, s) => n + s.size, 0);
	const fire = (type: string, e: object) => {
		for (const fn of [...(listeners.get(type) ?? [])]) fn(e);
	};
	return { canvas: canvas as unknown as HTMLCanvasElement, count, fire };
}

function fakeScene() {
	return { _beforeRender: [] as Array<() => void> } as unknown as SceneContext & { _beforeRender: Array<() => void> };
}

function newCamera(): ArcRotateCamera {
	return createArcRotateCamera(0.5, 1.0, 10, { x: 0, y: 0, z: 0 } as any);
}

/** Run one mouse drag (down, move, up) and then `frames` render frames of glide. */
function drag(
	c: ReturnType<typeof fakeCanvas>,
	scene: { _beforeRender: Array<() => void> },
	dx: number,
	dy: number,
	frames: number,
) {
	c.fire("pointerdown", { pointerId: 1, button: 0, pointerType: "mouse", clientX: 100, clientY: 100 });
	c.fire("pointermove", { pointerId: 1, button: 0, pointerType: "mouse", clientX: 100 + dx, clientY: 100 + dy });
	c.fire("pointerup", { pointerId: 1, button: 0, pointerType: "mouse", clientX: 100 + dx, clientY: 100 + dy });
	for (let i = 0; i < frames; i++) for (const fn of [...scene._beforeRender]) fn();
}

describe("attachFastOrbit", () => {
	it("turns the camera exactly twice as far as the default controls for the same drag", () => {
		const refCanvas = fakeCanvas();
		const refScene = fakeScene();
		const refCam = newCamera();
		const detachRef = attachControl(refCam, refCanvas.canvas, refScene);

		const fastCanvas = fakeCanvas();
		const fastScene = fakeScene();
		const fastCam = newCamera();
		const detachFast = attachFastOrbit(fastCam, fastCanvas.canvas, fastScene);

		const a0Ref = refCam.alpha, b0Ref = refCam.beta;
		const a0Fast = fastCam.alpha, b0Fast = fastCam.beta;

		drag(refCanvas, refScene, 37, -21, 0);
		drag(fastCanvas, fastScene, 37, -21, 0);
		// Input is unchanged: the library accumulates the same offsets; the doubling happens on the applied step.
		expect(fastCam.inertialAlphaOffset).toBe(refCam.inertialAlphaOffset);
		expect(fastCam.inertialBetaOffset).toBe(refCam.inertialBetaOffset);

		// Let both glide to rest and compare total travel.
		const refCam2 = refCam;
		for (let i = 0; i < 400; i++) {
			for (const fn of [...refScene._beforeRender]) fn();
			for (const fn of [...fastScene._beforeRender]) fn();
		}
		const refDa = refCam2.alpha - a0Ref, refDb = refCam2.beta - b0Ref;
		const fastDa = fastCam.alpha - a0Fast, fastDb = fastCam.beta - b0Fast;
		expect(Math.abs(refDa)).toBeGreaterThan(0);
		expect(fastDa).toBeCloseTo(2 * refDa, 9);
		expect(fastDb).toBeCloseTo(2 * refDb, 9);

		detachRef();
		detachFast();
	});

	it("leaves the wheel zoom exactly as the library default", () => {
		const refCanvas = fakeCanvas();
		const refScene = fakeScene();
		const refCam = newCamera();
		const detachRef = attachControl(refCam, refCanvas.canvas, refScene);

		const fastCanvas = fakeCanvas();
		const fastScene = fakeScene();
		const fastCam = newCamera();
		const detachFast = attachFastOrbit(fastCam, fastCanvas.canvas, fastScene);

		refCanvas.fire("wheel", { deltaY: 120, preventDefault() {} });
		fastCanvas.fire("wheel", { deltaY: 120, preventDefault() {} });
		expect(fastCam.inertialRadiusOffset).toBe(refCam.inertialRadiusOffset);

		detachRef();
		detachFast();
	});

	it("removes every listener and frame hook on cleanup, and leaves camera settings alone", () => {
		const c = fakeCanvas();
		const scene = fakeScene();
		const cam = newCamera();
		const originalSensibility = cam.angularSensibility;

		const detach = attachFastOrbit(cam, c.canvas, scene);
		expect(c.count()).toBeGreaterThan(0);
		expect(scene._beforeRender.length).toBe(3); // before-step, library inertia, after-step
		expect(cam.angularSensibility).toBe(originalSensibility);

		detach();
		detach(); // idempotent
		expect(c.count()).toBe(0);
		expect(scene._beforeRender.length).toBe(0);
		expect(cam.angularSensibility).toBe(originalSensibility);
	});

	it("doubles the glide for a small flick as well as a large drag", () => {
		const refCanvas = fakeCanvas();
		const refScene = fakeScene();
		const refCam = newCamera();
		const detachRef = attachControl(refCam, refCanvas.canvas, refScene);

		const fastCanvas = fakeCanvas();
		const fastScene = fakeScene();
		const fastCam = newCamera();
		const detachFast = attachFastOrbit(fastCam, fastCanvas.canvas, fastScene);

		// A small flick, then glide to rest.
		drag(refCanvas, refScene, 3, 2, 0);
		drag(fastCanvas, fastScene, 3, 2, 0);
		const a0 = refCam.alpha, b0 = refCam.beta;
		const fa0 = fastCam.alpha, fb0 = fastCam.beta;
		for (let i = 0; i < 400; i++) {
			for (const fn of [...refScene._beforeRender]) fn();
			for (const fn of [...fastScene._beforeRender]) fn();
		}
		expect(fastCam.alpha - fa0).toBeCloseTo(2 * (refCam.alpha - a0), 9);
		expect(fastCam.beta - fb0).toBeCloseTo(2 * (refCam.beta - b0), 9);

		detachRef();
		detachFast();
	});
});
