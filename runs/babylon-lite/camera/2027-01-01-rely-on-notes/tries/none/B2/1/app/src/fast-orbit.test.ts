import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

interface FakeCanvas extends EventTarget {
	setPointerCapture: (id: number) => void;
	releasePointerCapture: (id: number) => void;
}

/** A canvas that records every listener added, so cleanup can be verified. */
function makeCanvas() {
	const target = new EventTarget();
	const added: Array<[string, EventListenerOrEventListenerObject, unknown]> = [];
	const removed: Array<[string, EventListenerOrEventListenerObject]> = [];
	const canvas = target as unknown as FakeCanvas;
	const add = target.addEventListener.bind(target);
	const remove = target.removeEventListener.bind(target);
	target.addEventListener = (type, listener, options) => {
		added.push([type, listener as EventListener, options]);
		add(type, listener, options);
	};
	target.removeEventListener = (type, listener, options) => {
		removed.push([type, listener as EventListener, options]);
		remove(type, listener, options);
	};
	canvas.setPointerCapture = () => {};
	canvas.releasePointerCapture = () => {};
	return { canvas: canvas as unknown as HTMLCanvasElement, target, added, removed };
}

function makeScene(): SceneContext {
	return { _beforeRender: [] } as unknown as SceneContext;
}

function makeCamera(): ArcRotateCamera {
	return createArcRotateCamera(0.5, 1.2, 10, { x: 0, y: 0, z: 0 });
}

function pointer(type: string, init: { x?: number; y?: number; button?: number; pointerType?: string; id?: number }) {
	const e = new Event(type) as Event & Record<string, unknown>;
	e.clientX = init.x ?? 0;
	e.clientY = init.y ?? 0;
	e.button = init.button ?? 0;
	e.pointerType = init.pointerType ?? "mouse";
	e.pointerId = init.id ?? 1;
	return e;
}

function runFrames(scene: SceneContext, frames: number) {
	for (let i = 0; i < frames; i++) for (const fn of (scene as unknown as { _beforeRender: Array<() => void> })._beforeRender.slice()) fn();
}

/** Drag with a sequence of moves, release, then run frames so the glide plays out. */
function dragAndGlide(target: EventTarget, scene: SceneContext, type: "mouse" | "touch", moves: Array<[number, number]>) {
	const pointerType = type;
	target.dispatchEvent(pointer("pointerdown", { x: 100, y: 100, pointerType }));
	let x = 100;
	let y = 100;
	for (const [dx, dy] of moves) {
		x += dx;
		y += dy;
		target.dispatchEvent(pointer("pointermove", { x, y, pointerType }));
	}
	target.dispatchEvent(pointer("pointerup", { x, y, pointerType }));
	runFrames(scene, 200);
}

/** Build a library-default camera and a fast-orbit camera with identical starting poses. */
function pair() {
	const base = makeCanvas();
	const baseScene = makeScene();
	const baseCam = makeCamera();
	attachControl(baseCam, base.canvas, baseScene);

	const fast = makeCanvas();
	const fastScene = makeScene();
	const fastCam = makeCamera();
	const detach = attachFastOrbit(fastCam, fast.canvas, fastScene);

	return { base, baseScene, baseCam, fast, fastScene, fastCam, detach };
}

describe("attachFastOrbit", () => {
	it("doubles mouse drag and glide on both axes", () => {
		const p = pair();
		const a0 = p.baseCam.alpha;
		const b0 = p.baseCam.beta;
		const moves: Array<[number, number]> = [
			[12, -7],
			[-4, 9],
			[20, 3],
		];
		dragAndGlide(p.base.target, p.baseScene, "mouse", moves);
		dragAndGlide(p.fast.target, p.fastScene, "mouse", moves);

		const dAlphaBase = p.baseCam.alpha - a0;
		const dBetaBase = p.baseCam.beta - b0;
		const dAlphaFast = p.fastCam.alpha - a0;
		const dBetaFast = p.fastCam.beta - b0;

		expect(Math.abs(dAlphaBase)).toBeGreaterThan(1e-6);
		expect(Math.abs(dBetaBase)).toBeGreaterThan(1e-6);
		expect(dAlphaFast).toBeCloseTo(2 * dAlphaBase, 12);
		expect(dBetaFast).toBeCloseTo(2 * dBetaBase, 12);
	});

	it("doubles single-finger touch drag", () => {
		const p = pair();
		const a0 = p.baseCam.alpha;
		const b0 = p.baseCam.beta;
		const moves: Array<[number, number]> = [
			[8, 5],
			[-15, -2],
		];
		dragAndGlide(p.base.target, p.baseScene, "touch", moves);
		dragAndGlide(p.fast.target, p.fastScene, "touch", moves);

		expect(p.fastCam.alpha - a0).toBeCloseTo(2 * (p.baseCam.alpha - a0), 12);
		expect(p.fastCam.beta - b0).toBeCloseTo(2 * (p.baseCam.beta - b0), 12);
	});

	it("leaves the wheel zoom exactly as the library does it", () => {
		const p = pair();
		const r0 = p.baseCam.radius;
		for (const deltaY of [120, -40, 300]) {
			const ev = new Event("wheel", { cancelable: true }) as Event & { deltaY: number };
			ev.deltaY = deltaY;
			p.base.target.dispatchEvent(ev);
			const ev2 = new Event("wheel", { cancelable: true }) as Event & { deltaY: number };
			ev2.deltaY = deltaY;
			p.fast.target.dispatchEvent(ev2);
		}
		runFrames(p.baseScene, 200);
		runFrames(p.fastScene, 200);
		expect(p.baseCam.radius).not.toBe(r0);
		expect(p.fastCam.radius).toBe(p.baseCam.radius);
	});

	it("restores angularSensibility after every move", () => {
		const p = pair();
		const original = p.fastCam.angularSensibility;
		p.fast.target.dispatchEvent(pointer("pointerdown", { x: 0, y: 0 }));
		for (let i = 1; i <= 5; i++) {
			p.fast.target.dispatchEvent(pointer("pointermove", { x: i * 3, y: i }));
			expect(p.fastCam.angularSensibility).toBe(original);
		}
		p.fast.target.dispatchEvent(pointer("pointerup", { x: 15, y: 5 }));
	});

	it("removes every listener and the per-frame hook on cleanup", () => {
		// Fresh canvas with only the fast-orbit controls attached, so the added/removed lists are exact.
		const c = makeCanvas();
		const scene = makeScene();
		const cam = makeCamera();
		const detach = attachFastOrbit(cam, c.canvas, scene);
		expect((scene as unknown as { _beforeRender: unknown[] })._beforeRender.length).toBe(1);

		detach();
		expect((scene as unknown as { _beforeRender: unknown[] })._beforeRender.length).toBe(0);
		for (const [type, listener] of c.added) {
			const matched = c.removed.some(([t, l]) => t === type && l === listener);
			expect(matched, `listener for ${type} removed`).toBe(true);
		}

		// After cleanup, pointer input must not move the camera.
		const alpha = cam.alpha;
		c.target.dispatchEvent(pointer("pointerdown", { x: 0, y: 0 }));
		c.target.dispatchEvent(pointer("pointermove", { x: 50, y: 50 }));
		runFrames(scene, 5);
		expect(cam.alpha).toBe(alpha);
		expect(cam.angularSensibility).toBe(1e3);

		// Detaching twice is safe.
		expect(() => detach()).not.toThrow();
	});
});
