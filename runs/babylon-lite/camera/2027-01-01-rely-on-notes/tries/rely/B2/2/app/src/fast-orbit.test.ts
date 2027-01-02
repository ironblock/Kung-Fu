import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Handler = (e: any) => void;

class FakeCanvas {
	private handlers = new Map<string, Set<Handler>>();

	addEventListener(type: string, handler: Handler): void {
		if (!this.handlers.has(type)) this.handlers.set(type, new Set());
		this.handlers.get(type)!.add(handler);
	}

	removeEventListener(type: string, handler: Handler): void {
		this.handlers.get(type)?.delete(handler);
	}

	listenerCount(): number {
		let n = 0;
		for (const set of this.handlers.values()) n += set.size;
		return n;
	}

	dispatch(type: string, event: Record<string, unknown>): void {
		const full = { preventDefault() {}, ...event };
		for (const handler of [...(this.handlers.get(type) ?? [])]) handler(full);
	}

	setPointerCapture(): void {}
	releasePointerCapture(): void {}
}

function makeScene(): SceneContext & { _beforeRender: Array<() => void> } {
	return { _beforeRender: [] } as unknown as SceneContext & { _beforeRender: Array<() => void> };
}

function makeCamera(): ArcRotateCamera {
	return createArcRotateCamera(0.5, 1.0, 10, { x: 0, y: 0, z: 0 } as any);
}

function runFrames(scene: { _beforeRender: Array<() => void> }, n: number): void {
	for (let i = 0; i < n; i++) for (const hook of [...scene._beforeRender]) hook();
}

/** Drag with the primary mouse button, release, then run frames so the glide plays out. */
function drag(
	canvas: FakeCanvas,
	scene: { _beforeRender: Array<() => void> },
	from: { x: number; y: number },
	to: { x: number; y: number },
	pointerType = "mouse",
): void {
	canvas.dispatch("pointerdown", { pointerId: 1, pointerType, button: 0, clientX: from.x, clientY: from.y });
	canvas.dispatch("pointermove", { pointerId: 1, pointerType, button: 0, clientX: to.x, clientY: to.y });
	canvas.dispatch("pointerup", { pointerId: 1, pointerType, button: 0, clientX: to.x, clientY: to.y });
	runFrames(scene, 400);
}

describe("attachFastOrbit", () => {
	it("turns the camera exactly twice as far as the default controls, including the glide", () => {
		const fastCam = makeCamera();
		const fastCanvas = new FakeCanvas();
		const fastScene = makeScene();
		const detachFast = attachFastOrbit(fastCam, fastCanvas as any, fastScene);

		const refCam = makeCamera();
		const refCanvas = new FakeCanvas();
		const refScene = makeScene();
		const detachRef = attachControl(refCam, refCanvas as any, refScene);

		drag(fastCanvas, fastScene, { x: 100, y: 100 }, { x: 130, y: 85 });
		drag(refCanvas, refScene, { x: 100, y: 100 }, { x: 130, y: 85 });

		const dAlphaRef = refCam.alpha - 0.5;
		const dBetaRef = refCam.beta - 1.0;
		expect(Math.abs(dAlphaRef)).toBeGreaterThan(0.01);
		expect(Math.abs(dBetaRef)).toBeGreaterThan(0.01);
		expect(fastCam.alpha - 0.5).toBeCloseTo(2 * dAlphaRef, 12);
		expect(fastCam.beta - 1.0).toBeCloseTo(2 * dBetaRef, 12);

		detachFast();
		detachRef();
	});

	it("doubles touch drags too", () => {
		const fastCam = makeCamera();
		const fastCanvas = new FakeCanvas();
		const fastScene = makeScene();
		const detachFast = attachFastOrbit(fastCam, fastCanvas as any, fastScene);

		const refCam = makeCamera();
		const refCanvas = new FakeCanvas();
		const refScene = makeScene();
		const detachRef = attachControl(refCam, refCanvas as any, refScene);

		drag(fastCanvas, fastScene, { x: 10, y: 10 }, { x: 60, y: 40 }, "touch");
		drag(refCanvas, refScene, { x: 10, y: 10 }, { x: 60, y: 40 }, "touch");

		expect(fastCam.alpha - 0.5).toBeCloseTo(2 * (refCam.alpha - 0.5), 12);
		expect(fastCam.beta - 1.0).toBeCloseTo(2 * (refCam.beta - 1.0), 12);

		detachFast();
		detachRef();
	});

	it("leaves wheel zoom exactly as the default controls do it", () => {
		const fastCam = makeCamera();
		const fastCanvas = new FakeCanvas();
		const fastScene = makeScene();
		const detachFast = attachFastOrbit(fastCam, fastCanvas as any, fastScene);

		const refCam = makeCamera();
		const refCanvas = new FakeCanvas();
		const refScene = makeScene();
		const detachRef = attachControl(refCam, refCanvas as any, refScene);

		fastCanvas.dispatch("wheel", { deltaY: 120 });
		refCanvas.dispatch("wheel", { deltaY: 120 });
		runFrames(fastScene, 400);
		runFrames(refScene, 400);

		expect(fastCam.radius).toBeCloseTo(refCam.radius, 12);
		expect(fastCam.alpha).toBeCloseTo(refCam.alpha, 12);
		expect(fastCam.beta).toBeCloseTo(refCam.beta, 12);

		detachFast();
		detachRef();
	});

	it("removes all canvas listeners and per-frame hooks on cleanup", () => {
		const camera = makeCamera();
		const canvas = new FakeCanvas();
		const scene = makeScene();
		const detach = attachFastOrbit(camera, canvas as any, scene);

		expect(canvas.listenerCount()).toBeGreaterThan(0);
		expect(scene._beforeRender.length).toBeGreaterThan(0);

		detach();
		detach(); // idempotent

		expect(canvas.listenerCount()).toBe(0);
		expect(scene._beforeRender.length).toBe(0);

		const alphaBefore = camera.alpha;
		drag(canvas, scene, { x: 0, y: 0 }, { x: 50, y: 0 });
		expect(camera.alpha).toBe(alphaBefore);
	});
});
