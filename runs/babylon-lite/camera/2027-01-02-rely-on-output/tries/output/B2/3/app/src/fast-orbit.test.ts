import { describe, it, expect } from "vitest";
import { attachControl } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit.ts";

type Handler = (e: any) => void;

function makeCanvas() {
	const listeners = new Map<string, Set<Handler>>();
	const canvas = {
		addEventListener(ev: string, h: Handler) {
			if (!listeners.has(ev)) listeners.set(ev, new Set());
			listeners.get(ev)!.add(h);
		},
		removeEventListener(ev: string, h: Handler) {
			listeners.get(ev)?.delete(h);
		},
		setPointerCapture() {},
		releasePointerCapture() {},
		count() {
			let n = 0;
			for (const s of listeners.values()) n += s.size;
			return n;
		},
		fire(ev: string, e: any) {
			for (const h of [...(listeners.get(ev) ?? [])]) h(e);
		},
	};
	return canvas;
}

function makeCamera(angularSensibility = 1000) {
	return {
		alpha: 0,
		beta: 1,
		radius: 10,
		target: { x: 0, y: 0, z: 0 },
		angularSensibility,
		panningSensibility: 1000,
		inertia: 0.9,
		panningInertia: 0.9,
		wheelPrecision: 3,
		inertialAlphaOffset: 0,
		inertialBetaOffset: 0,
		inertialRadiusOffset: 0,
		inertialPanningX: 0,
		inertialPanningY: 0,
	};
}

function makeScene() {
	return { _beforeRender: [] as Array<() => void> };
}

function frame(scene: { _beforeRender: Array<() => void> }) {
	for (const f of [...scene._beforeRender]) f();
}

/** Drag by (dx, dy) in one pointer move, then run frames until the glide settles. */
function dragAndGlide(attach: (camera: any, canvas: any, scene: any) => () => void, dx: number, dy: number) {
	const camera = makeCamera();
	const canvas = makeCanvas();
	const scene = makeScene();
	const detach = attach(camera as unknown as ArcRotateCamera, canvas as unknown as HTMLCanvasElement, scene as unknown as SceneContext);
	canvas.fire("pointerdown", { button: 0, pointerType: "mouse", pointerId: 1, clientX: 100, clientY: 100 });
	canvas.fire("pointermove", { pointerId: 1, clientX: 100 + dx, clientY: 100 + dy });
	canvas.fire("pointerup", { pointerId: 1 });
	const afterDrag = { alpha: camera.alpha, beta: camera.beta };
	for (let i = 0; i < 400; i++) frame(scene);
	return { camera, canvas, scene, detach, afterDrag };
}

describe("attachFastOrbit", () => {
	it("turns the camera exactly twice as far as the library default for the same drag", () => {
		const base = dragAndGlide((c, cv, s) => attachControl(c, cv, s), 30, -12);
		const fast = dragAndGlide((c, cv, s) => attachFastOrbit(c, cv, s), 30, -12);

		expect(fast.afterDrag.alpha).toBeCloseTo(2 * base.afterDrag.alpha, 12);
		expect(fast.afterDrag.beta).toBeCloseTo(1 + 2 * (base.afterDrag.beta - 1), 12);
		expect(fast.camera.alpha).toBeCloseTo(2 * base.camera.alpha, 9);
		expect(fast.camera.beta).toBeCloseTo(1 + 2 * (base.camera.beta - 1), 9);
		expect(Math.abs(base.camera.alpha)).toBeGreaterThan(0);
	});

	it("leaves wheel zoom unchanged", () => {
		const base = makeCamera();
		const fast = makeCamera();
		const baseCanvas = makeCanvas();
		const fastCanvas = makeCanvas();
		const baseScene = makeScene();
		const fastScene = makeScene();
		const d1 = attachControl(base as any, baseCanvas as any, baseScene as any);
		const d2 = attachFastOrbit(fast as any, fastCanvas as any, fastScene as any);
		baseCanvas.fire("wheel", { deltaY: 120, preventDefault() {} });
		fastCanvas.fire("wheel", { deltaY: 120, preventDefault() {} });
		expect(fast.inertialRadiusOffset).toBe(base.inertialRadiusOffset);
		d1();
		d2();
	});

	it("cleanup removes all listeners and both frame hooks, and is idempotent", () => {
		const { camera, canvas, scene, detach } = dragAndGlide((c, cv, s) => attachFastOrbit(c, cv, s), 10, 0);
		expect(camera.angularSensibility).toBe(1000);
		// library inertia hook + our before/after hooks
		expect(scene._beforeRender.length).toBe(3);
		expect(canvas.count()).toBeGreaterThan(0);

		detach();
		expect(scene._beforeRender.length).toBe(0);
		expect(canvas.count()).toBe(0);

		const alphaAfterDetach = camera.alpha;
		frame(scene);
		expect(camera.alpha).toBe(alphaAfterDetach);

		detach();
		expect(scene._beforeRender.length).toBe(0);
	});
});
