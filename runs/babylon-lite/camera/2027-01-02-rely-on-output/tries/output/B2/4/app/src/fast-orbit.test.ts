import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Listener = (e: any) => void;

function fakeCanvas() {
	const listeners = new Map<string, Set<Listener>>();
	const canvas = {
		addEventListener(ev: string, h: Listener) {
			if (!listeners.has(ev)) listeners.set(ev, new Set());
			listeners.get(ev)!.add(h);
		},
		removeEventListener(ev: string, h: Listener) {
			listeners.get(ev)?.delete(h);
		},
		setPointerCapture() {},
		releasePointerCapture() {},
	};
	const fire = (ev: string, e: any) => {
		for (const h of listeners.get(ev) ?? []) h({ preventDefault() {}, ...e });
	};
	const count = () => [...listeners.values()].reduce((n, s) => n + s.size, 0);
	return { canvas: canvas as unknown as HTMLCanvasElement, fire, count };
}

function fakeScene() {
	return { _beforeRender: [] as Array<() => void> } as unknown as SceneContext & { _beforeRender: Array<() => void> };
}

function newCamera(): ArcRotateCamera {
	return createArcRotateCamera(0.5, 1.0, 10, { x: 0, y: 0, z: 0 } as any);
}

function frame(scene: { _beforeRender: Array<() => void> }, n = 1) {
	for (let i = 0; i < n; i++) for (const f of [...scene._beforeRender]) f();
}

function drag(fire: (ev: string, e: any) => void, dx: number, dy: number) {
	fire("pointerdown", { button: 0, pointerType: "mouse", pointerId: 1, clientX: 100, clientY: 100 });
	fire("pointermove", { pointerType: "mouse", pointerId: 1, clientX: 100 + dx, clientY: 100 + dy });
	fire("pointerup", { pointerId: 1 });
}

describe("attachFastOrbit", () => {
	it("turns the camera twice as far as the stock controls for the same drag", () => {
		const plainCam = newCamera();
		const plain = fakeCanvas();
		const plainScene = fakeScene();
		const detachPlain = attachControl(plainCam, plain.canvas, plainScene);
		drag(plain.fire, 30, -20);

		const fastCam = newCamera();
		const fast = fakeCanvas();
		const fastScene = fakeScene();
		const detachFast = attachFastOrbit(fastCam, fast.canvas, fastScene);
		drag(fast.fire, 30, -20);

		expect(fastCam.inertialAlphaOffset).toBeCloseTo(2 * plainCam.inertialAlphaOffset, 12);
		expect(fastCam.inertialBetaOffset).toBeCloseTo(2 * plainCam.inertialBetaOffset, 12);

		// Glide after release: both cameras decay the same way, so the total turn is doubled.
		const a0 = plainCam.alpha, b0 = plainCam.beta;
		const fa0 = fastCam.alpha, fb0 = fastCam.beta;
		frame(plainScene, 300);
		frame(fastScene, 300);
		expect(fastCam.alpha - fa0).toBeCloseTo(2 * (plainCam.alpha - a0), 9);
		expect(fastCam.beta - fb0).toBeCloseTo(2 * (plainCam.beta - b0), 9);

		detachPlain();
		detachFast();
	});

	it("doubles the glide for small drags too, where the stop threshold matters most", () => {
		for (const [dx, dy] of [[1, 0], [2, 1], [3, -2], [7, 5]]) {
			const plainCam = newCamera();
			const plain = fakeCanvas();
			const plainScene = fakeScene();
			const detachPlain = attachControl(plainCam, plain.canvas, plainScene);
			drag(plain.fire, dx, dy);

			const fastCam = newCamera();
			const fast = fakeCanvas();
			const fastScene = fakeScene();
			const detachFast = attachFastOrbit(fastCam, fast.canvas, fastScene);
			drag(fast.fire, dx, dy);

			const a0 = plainCam.alpha, b0 = plainCam.beta;
			const fa0 = fastCam.alpha, fb0 = fastCam.beta;
			frame(plainScene, 300);
			frame(fastScene, 300);
			expect(fastCam.alpha - fa0).toBeCloseTo(2 * (plainCam.alpha - a0), 12);
			expect(fastCam.beta - fb0).toBeCloseTo(2 * (plainCam.beta - b0), 12);

			detachPlain();
			detachFast();
		}
	});

	it("leaves wheel zoom exactly as the stock controls do", () => {
		const plainCam = newCamera();
		const plain = fakeCanvas();
		const detachPlain = attachControl(plainCam, plain.canvas, fakeScene());
		plain.fire("wheel", { deltaY: 120 });

		const fastCam = newCamera();
		const fast = fakeCanvas();
		const detachFast = attachFastOrbit(fastCam, fast.canvas, fakeScene());
		fast.fire("wheel", { deltaY: 120 });

		expect(fastCam.inertialRadiusOffset).toBe(plainCam.inertialRadiusOffset);
		detachPlain();
		detachFast();
	});

	it("removes every listener and the per-frame hook on detach, and restores sensitivity", () => {
		const cam = newCamera();
		const original = cam.angularSensibility;
		const { canvas, fire, count } = fakeCanvas();
		const scene = fakeScene();
		const detach = attachFastOrbit(cam, canvas, scene);
		expect(count()).toBeGreaterThan(0);
		expect(scene._beforeRender.length).toBe(2); // library inertia hook + our correction hook

		detach();
		detach(); // idempotent
		expect(count()).toBe(0);
		expect(scene._beforeRender.length).toBe(0);
		expect(cam.angularSensibility).toBe(original);

		// After detaching, a drag does nothing.
		drag(fire, 50, 50);
		expect(cam.inertialAlphaOffset).toBe(0);
	});
});
