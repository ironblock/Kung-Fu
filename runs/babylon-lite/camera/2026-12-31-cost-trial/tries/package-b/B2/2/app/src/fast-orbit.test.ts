import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Listener = (e: Event) => void;

/** Minimal canvas stand-in that records listener additions and removals. */
class FakeCanvas {
	readonly listeners = new Map<string, Set<Listener>>();
	addCount = 0;
	removeCount = 0;

	addEventListener(type: string, fn: Listener): void {
		let set = this.listeners.get(type);
		if (!set) this.listeners.set(type, (set = new Set()));
		set.add(fn);
		this.addCount++;
	}

	removeEventListener(type: string, fn: Listener): void {
		this.listeners.get(type)?.delete(fn);
		this.removeCount++;
	}

	setPointerCapture(): void {}
	releasePointerCapture(): void {}

	liveListenerCount(): number {
		let n = 0;
		for (const set of this.listeners.values()) n += set.size;
		return n;
	}

	dispatch(type: string, props: Record<string, unknown>): void {
		const ev = new Event(type, { cancelable: true });
		Object.assign(ev, { pointerId: 1, button: 0, pointerType: "mouse", ...props });
		for (const fn of [...(this.listeners.get(type) ?? [])]) fn(ev);
	}
}

function makeScene(): { scene: SceneContext; frame: () => void; hooks: () => number } {
	const beforeRender: Array<() => void> = [];
	const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
	return {
		scene,
		frame: () => [...beforeRender].forEach((f) => f()),
		hooks: () => beforeRender.length,
	};
}

function makeCamera(): ArcRotateCamera {
	return createArcRotateCamera(0.5, 1.2, 10, { x: 0, y: 0, z: 0 });
}

/** Drag from (0,0) to (dx,dy), release, then run frames until the glide settles. */
function dragAndSettle(
	canvas: FakeCanvas,
	frame: () => void,
	camera: ArcRotateCamera,
	dx: number,
	dy: number,
	pointerType = "mouse",
): { alpha: number; beta: number } {
	const alpha0 = camera.alpha;
	const beta0 = camera.beta;
	canvas.dispatch("pointerdown", { clientX: 0, clientY: 0, pointerType });
	canvas.dispatch("pointermove", { clientX: dx, clientY: dy, pointerType });
	canvas.dispatch("pointerup", { clientX: dx, clientY: dy, pointerType });
	for (let i = 0; i < 600; i++) frame();
	return { alpha: camera.alpha - alpha0, beta: camera.beta - beta0 };
}

describe("attachFastOrbit", () => {
	it("turns the camera twice as far horizontally, including the glide", () => {
		const fastCam = makeCamera();
		const fastCanvas = new FakeCanvas();
		const fastScene = makeScene();
		const detach = attachFastOrbit(fastCam, fastCanvas as unknown as HTMLCanvasElement, fastScene.scene);

		const defCam = makeCamera();
		const defCanvas = new FakeCanvas();
		const defScene = makeScene();
		const detachDefault = attachControl(defCam, defCanvas as unknown as HTMLCanvasElement, defScene.scene);

		const fast = dragAndSettle(fastCanvas, fastScene.frame, fastCam, 120, 0);
		const def = dragAndSettle(defCanvas, defScene.frame, defCam, 120, 0);

		expect(def.alpha).not.toBe(0);
		expect(fast.alpha / def.alpha).toBeCloseTo(2, 9);
		expect(fast.beta).toBeCloseTo(0, 12);

		detach();
		detachDefault();
	});

	it("turns the camera twice as far vertically, including the glide", () => {
		const fastCam = makeCamera();
		const fastCanvas = new FakeCanvas();
		const fastScene = makeScene();
		const detach = attachFastOrbit(fastCam, fastCanvas as unknown as HTMLCanvasElement, fastScene.scene);

		const defCam = makeCamera();
		const defCanvas = new FakeCanvas();
		const defScene = makeScene();
		const detachDefault = attachControl(defCam, defCanvas as unknown as HTMLCanvasElement, defScene.scene);

		const fast = dragAndSettle(fastCanvas, fastScene.frame, fastCam, 0, 30);
		const def = dragAndSettle(defCanvas, defScene.frame, defCam, 0, 30);

		expect(def.beta).not.toBe(0);
		expect(fast.beta / def.beta).toBeCloseTo(2, 9);

		detach();
		detachDefault();
	});

	it("doubles touch drags too", () => {
		const fastCam = makeCamera();
		const fastCanvas = new FakeCanvas();
		const fastScene = makeScene();
		const detach = attachFastOrbit(fastCam, fastCanvas as unknown as HTMLCanvasElement, fastScene.scene);

		const defCam = makeCamera();
		const defCanvas = new FakeCanvas();
		const defScene = makeScene();
		const detachDefault = attachControl(defCam, defCanvas as unknown as HTMLCanvasElement, defScene.scene);

		const fast = dragAndSettle(fastCanvas, fastScene.frame, fastCam, 50, 20, "touch");
		const def = dragAndSettle(defCanvas, defScene.frame, defCam, 50, 20, "touch");

		expect(def.alpha).not.toBe(0);
		expect(fast.alpha / def.alpha).toBeCloseTo(2, 9);
		expect(fast.beta / def.beta).toBeCloseTo(2, 9);

		detach();
		detachDefault();
	});

	it("leaves wheel zoom identical to the library default", () => {
		const fastCam = makeCamera();
		const fastCanvas = new FakeCanvas();
		const fastScene = makeScene();
		const detach = attachFastOrbit(fastCam, fastCanvas as unknown as HTMLCanvasElement, fastScene.scene);

		const defCam = makeCamera();
		const defCanvas = new FakeCanvas();
		const defScene = makeScene();
		const detachDefault = attachControl(defCam, defCanvas as unknown as HTMLCanvasElement, defScene.scene);

		fastCanvas.dispatch("wheel", { deltaY: 100 });
		defCanvas.dispatch("wheel", { deltaY: 100 });
		for (let i = 0; i < 600; i++) {
			fastScene.frame();
			defScene.frame();
		}

		expect(fastCam.radius).toBeCloseTo(defCam.radius, 12);
		expect(fastCam.radius).not.toBe(10);

		detach();
		detachDefault();
	});

	it("removes every listener and the per-frame hook, and restores sensitivity", () => {
		const cam = makeCamera();
		const original = cam.angularSensibility;
		const canvas = new FakeCanvas();
		const { scene, hooks } = makeScene();

		const detach = attachFastOrbit(cam, canvas as unknown as HTMLCanvasElement, scene);
		expect(canvas.liveListenerCount()).toBeGreaterThan(0);
		expect(hooks()).toBe(1);
		expect(cam.angularSensibility).toBe(original / 2);

		detach();
		expect(canvas.liveListenerCount()).toBe(0);
		expect(canvas.addCount).toBe(canvas.removeCount);
		expect(hooks()).toBe(0);
		expect(cam.angularSensibility).toBe(original);

		// Idempotent.
		expect(() => detach()).not.toThrow();
		expect(hooks()).toBe(0);
	});

	it("does not keep the camera's sensitivity changed when the caller changed it while attached", () => {
		const cam = makeCamera();
		const canvas = new FakeCanvas();
		const { scene } = makeScene();
		const detach = attachFastOrbit(cam, canvas as unknown as HTMLCanvasElement, scene);
		cam.angularSensibility = 700;
		detach();
		expect(cam.angularSensibility).toBe(700);
	});
});
