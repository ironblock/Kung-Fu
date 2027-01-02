import { describe, it, expect } from "vitest";
import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Handler = (e: any) => void;

/** Minimal canvas: records listeners and lets tests fire pointer and wheel events. */
class FakeCanvas {
	readonly listeners = new Map<string, Set<Handler>>();

	addEventListener(type: string, handler: Handler): void {
		let set = this.listeners.get(type);
		if (!set) this.listeners.set(type, (set = new Set()));
		set.add(handler);
	}

	removeEventListener(type: string, handler: Handler): void {
		this.listeners.get(type)?.delete(handler);
	}

	setPointerCapture(_id: number): void {}
	releasePointerCapture(_id: number): void {}

	listenerCount(): number {
		let n = 0;
		for (const set of this.listeners.values()) n += set.size;
		return n;
	}

	fire(type: string, e: any): void {
		for (const h of [...(this.listeners.get(type) ?? [])]) h(e);
	}
}

function makeCamera(): ArcRotateCamera {
	return {
		alpha: 1,
		beta: 1.2,
		radius: 10,
		target: { x: 0, y: 0, z: 0 },
		inertia: 0.9,
		panningInertia: 0.9,
		angularSensibility: 1000,
		panningSensibility: 50,
		wheelPrecision: 3,
		inertialAlphaOffset: 0,
		inertialBetaOffset: 0,
		inertialRadiusOffset: 0,
		inertialPanningX: 0,
		inertialPanningY: 0,
	} as unknown as ArcRotateCamera;
}

function makeScene(): SceneContext {
	return { _beforeRender: [] as Array<() => void> } as unknown as SceneContext;
}

function hooksOf(scene: SceneContext): Array<(deltaMs: number) => void> {
	return (scene as any)._beforeRender;
}

function drag(canvas: FakeCanvas, from: [number, number], to: [number, number]): void {
	canvas.fire("pointerdown", { pointerId: 1, pointerType: "mouse", button: 0, clientX: from[0], clientY: from[1] });
	canvas.fire("pointermove", { pointerId: 1, pointerType: "mouse", button: 0, clientX: to[0], clientY: to[1] });
	canvas.fire("pointerup", { pointerId: 1, pointerType: "mouse", button: 0, clientX: to[0], clientY: to[1] });
}

function runFrames(scene: SceneContext, n: number): void {
	for (let i = 0; i < n; i++) for (const f of [...hooksOf(scene)]) f(16);
}

/** Two identical cameras, one driven by the library and one by attachFastOrbit. */
function pair() {
	const baseCam = makeCamera();
	const baseCanvas = new FakeCanvas();
	const baseScene = makeScene();
	attachControl(baseCam, baseCanvas as any, baseScene);

	const fastCam = makeCamera();
	const fastCanvas = new FakeCanvas();
	const fastScene = makeScene();
	attachFastOrbit(fastCam, fastCanvas as any, fastScene);

	return { baseCam, baseCanvas, baseScene, fastCam, fastCanvas, fastScene };
}

describe("attachFastOrbit", () => {
	it("turns the camera twice as far as the library default for the same drag, in both axes", () => {
		const p = pair();
		const a0 = { alpha: p.baseCam.alpha, beta: p.baseCam.beta };
		const b0 = { alpha: p.fastCam.alpha, beta: p.fastCam.beta };

		drag(p.baseCanvas, [100, 100], [130, 60]);
		drag(p.fastCanvas, [100, 100], [130, 60]);
		runFrames(p.baseScene, 1);
		runFrames(p.fastScene, 1);

		const baseDAlpha = p.baseCam.alpha - a0.alpha;
		const baseDBeta = p.baseCam.beta - a0.beta;
		expect(baseDAlpha).not.toBe(0);
		expect(baseDBeta).not.toBe(0);
		expect(p.fastCam.alpha - b0.alpha).toBeCloseTo(2 * baseDAlpha, 12);
		expect(p.fastCam.beta - b0.beta).toBeCloseTo(2 * baseDBeta, 12);
	});

	it("keeps the doubled turn exactly through the glide after release", () => {
		const p = pair();
		const a0 = p.baseCam.alpha;
		const b0 = p.fastCam.alpha;

		drag(p.baseCanvas, [100, 100], [160, 100]);
		drag(p.fastCanvas, [100, 100], [160, 100]);
		runFrames(p.baseScene, 300);
		runFrames(p.fastScene, 300);

		const baseTurn = p.baseCam.alpha - a0;
		const fastTurn = p.fastCam.alpha - b0;
		expect(baseTurn).not.toBe(0);
		expect(fastTurn).toBeCloseTo(2 * baseTurn, 12);
	});

	it("keeps the doubled turn for a small flick as well", () => {
		const p = pair();
		const a0 = p.baseCam.alpha;
		const b0 = p.fastCam.alpha;

		drag(p.baseCanvas, [100, 100], [105, 100]);
		drag(p.fastCanvas, [100, 100], [105, 100]);
		runFrames(p.baseScene, 300);
		runFrames(p.fastScene, 300);

		expect(p.baseCam.alpha - a0).not.toBe(0);
		expect(p.fastCam.alpha - b0).toBeCloseTo(2 * (p.baseCam.alpha - a0), 12);
	});

	it("keeps beta inside the library's bounds when dragged into the wall", () => {
		const p = pair();
		drag(p.baseCanvas, [100, 100], [100, 2100]);
		drag(p.fastCanvas, [100, 100], [100, 2100]);
		runFrames(p.baseScene, 300);
		runFrames(p.fastScene, 300);

		const min = 0.01;
		const max = Math.PI - 0.01;
		expect(p.fastCam.beta).toBeGreaterThanOrEqual(min - 1e-12);
		expect(p.fastCam.beta).toBeLessThanOrEqual(max + 1e-12);
		expect(p.fastCam.beta).toBeCloseTo(p.baseCam.beta, 12);
	});

	it("leaves wheel zoom exactly as the library default", () => {
		const p = pair();
		const wheel = { deltaY: 120, preventDefault() {} };
		p.baseCanvas.fire("wheel", wheel);
		p.fastCanvas.fire("wheel", wheel);

		expect(p.fastCam.inertialRadiusOffset).toBe(p.baseCam.inertialRadiusOffset);
		expect(p.fastCam.inertialRadiusOffset).not.toBe(0);
	});

	it("does not change the camera's sensitivity settings", () => {
		const cam = makeCamera();
		attachFastOrbit(cam, new FakeCanvas() as any, makeScene());
		expect(cam.angularSensibility).toBe(1000);
	});

	it("removes all listeners and frame hooks on cleanup", () => {
		const cam = makeCamera();
		const canvas = new FakeCanvas();
		const scene = makeScene();
		const detach = attachFastOrbit(cam, canvas as any, scene);

		expect(canvas.listenerCount()).toBeGreaterThan(0);
		expect(hooksOf(scene).length).toBe(3);

		detach();
		expect(canvas.listenerCount()).toBe(0);
		expect(hooksOf(scene).length).toBe(0);

		// A second call is a no-op.
		expect(() => detach()).not.toThrow();
		expect(hooksOf(scene).length).toBe(0);

		// Drags after detach do nothing.
		const alpha = cam.alpha;
		drag(canvas, [0, 0], [50, 50]);
		runFrames(scene, 5);
		expect(cam.alpha).toBe(alpha);
	});

	it("leaves other frame hooks in place when detached", () => {
		const cam = makeCamera();
		const canvas = new FakeCanvas();
		const scene = makeScene();
		const other = () => {};
		hooksOf(scene).push(other);
		const detach = attachFastOrbit(cam, canvas as any, scene);
		detach();
		expect(hooksOf(scene)).toEqual([other]);
	});
});
