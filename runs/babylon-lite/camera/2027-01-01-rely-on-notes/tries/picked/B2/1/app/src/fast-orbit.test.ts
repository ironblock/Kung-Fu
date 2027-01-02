import { describe, expect, it } from "vitest";
import { attachControl, createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";

type Frame = (deltaMs: number) => void;

/** Minimal stand-in for a scene: the only thing the controls need is the per-frame hook list. */
function makeScene() {
	const hooks: Frame[] = [];
	const scene = { _beforeRender: hooks } as unknown as SceneContext;
	const runFrames = (n: number) => {
		for (let i = 0; i < n; i++) for (const hook of [...hooks]) hook(1000 / 60);
	};
	return { scene, hooks, runFrames };
}

/** Canvas stand-in that records which listeners are registered, so cleanup can be checked. */
class FakeCanvas extends EventTarget {
	readonly live = new Map<string, Set<EventListenerOrEventListenerObject>>();

	override addEventListener(type: string, listener: EventListenerOrEventListenerObject | null, options?: AddEventListenerOptions | boolean): void {
		if (!listener) return;
		super.addEventListener(type, listener, options);
		let set = this.live.get(type);
		if (!set) this.live.set(type, (set = new Set()));
		set.add(listener);
	}

	override removeEventListener(type: string, listener: EventListenerOrEventListenerObject | null, options?: EventListenerOptions | boolean): void {
		if (!listener) return;
		super.removeEventListener(type, listener, options);
		this.live.get(type)?.delete(listener);
	}

	liveCount(): number {
		let n = 0;
		for (const set of this.live.values()) n += set.size;
		return n;
	}

	setPointerCapture(): void {}
	releasePointerCapture(): void {}
}

type PointerInit = { clientX: number; clientY: number; button?: number; pointerType?: string; pointerId?: number };

function pointer(canvas: FakeCanvas, type: string, init: PointerInit): void {
	const e = new Event(type, { cancelable: true });
	Object.assign(e, { button: 0, pointerType: "mouse", pointerId: 1, ...init });
	canvas.dispatchEvent(e);
}

function wheel(canvas: FakeCanvas, deltaY: number): void {
	const e = new Event("wheel", { cancelable: true });
	Object.assign(e, { deltaY });
	canvas.dispatchEvent(e);
}

function makeCamera(): ArcRotateCamera {
	return createArcRotateCamera(0.5, 1.2, 5, { x: 0, y: 0, z: 0 });
}

/** Reference rig: the library's own controls, untouched. */
function referenceRig() {
	const camera = makeCamera();
	const canvas = new FakeCanvas();
	const sc = makeScene();
	const detach = attachControl(camera, canvas as unknown as HTMLCanvasElement, sc.scene);
	return { camera, canvas, ...sc, detach };
}

/** Rig under test: the same start pose with attachFastOrbit. */
function fastRig() {
	const camera = makeCamera();
	const canvas = new FakeCanvas();
	const sc = makeScene();
	const detach = attachFastOrbit(camera, canvas as unknown as HTMLCanvasElement, sc.scene);
	return { camera, canvas, ...sc, detach };
}

/** Run the same input on both rigs, frame by frame, and check that the fast one moved 2x. */
function expectDoubleTurn(
	input: (canvas: FakeCanvas) => void,
	frames: number,
	fieldsToCheck: Array<"alpha" | "beta">,
) {
	const ref = referenceRig();
	const fast = fastRig();
	const start = { alpha: ref.camera.alpha, beta: ref.camera.beta };
	input(ref.canvas);
	input(fast.canvas);
	let moved = 0;
	for (let f = 0; f < frames; f++) {
		ref.runFrames(1);
		fast.runFrames(1);
		for (const k of fieldsToCheck) {
			const refDelta = ref.camera[k] - start[k];
			const fastDelta = fast.camera[k] - start[k];
			expect(fastDelta).toBeCloseTo(2 * refDelta, 12);
			moved += Math.abs(refDelta);
		}
	}
	expect(moved).toBeGreaterThan(0.01); // the drag really did something, so the check is not vacuous
	return { ref, fast };
}

describe("attachFastOrbit drag gain", () => {
	it("turns a mouse drag twice as far, horizontally and vertically, including the glide", () => {
		expectDoubleTurn(
			(canvas) => {
				pointer(canvas, "pointerdown", { clientX: 100, clientY: 100 });
				pointer(canvas, "pointermove", { clientX: 130, clientY: 90 });
				pointer(canvas, "pointermove", { clientX: 190, clientY: 60 });
				pointer(canvas, "pointerup", { clientX: 190, clientY: 60 });
			},
			300,
			["alpha", "beta"],
		);
	});

	it("turns a touch drag twice as far", () => {
		expectDoubleTurn(
			(canvas) => {
				pointer(canvas, "pointerdown", { clientX: 50, clientY: 200, pointerType: "touch" });
				pointer(canvas, "pointermove", { clientX: 10, clientY: 150, pointerType: "touch" });
				pointer(canvas, "pointerup", { clientX: 10, clientY: 150, pointerType: "touch" });
			},
			200,
			["alpha", "beta"],
		);
	});

	it("keeps the gain when a drag is made in many small moves", () => {
		expectDoubleTurn(
			(canvas) => {
				pointer(canvas, "pointerdown", { clientX: 0, clientY: 0 });
				for (let i = 1; i <= 40; i++) pointer(canvas, "pointermove", { clientX: i * 3, clientY: -i });
				pointer(canvas, "pointerup", { clientX: 120, clientY: -40 });
			},
			240,
			["alpha", "beta"],
		);
	});

	it("caps the doubled beta at the same pole bound as the library", () => {
		// A drag far past the pole: both rigs must end pinned to the same bound.
		const ref = referenceRig();
		const fast = fastRig();
		for (const rig of [ref, fast]) {
			pointer(rig.canvas, "pointerdown", { clientX: 0, clientY: 0 });
			pointer(rig.canvas, "pointermove", { clientX: 0, clientY: 2000 });
			pointer(rig.canvas, "pointerup", { clientX: 0, clientY: 2000 });
			rig.runFrames(300);
		}
		// Dragging down lowers beta, so the bound hit is the lower pole (0.01 in the library).
		expect(ref.camera.beta).toBeLessThan(0.02);
		expect(fast.camera.beta).toBe(ref.camera.beta);
		expect(fast.camera.beta).toBeGreaterThan(0);
	});
});

describe("attachFastOrbit leaves everything else alone", () => {
	it("keeps wheel zoom identical to the library's", () => {
		const ref = referenceRig();
		const fast = fastRig();
		wheel(ref.canvas, 120);
		wheel(fast.canvas, 120);
		ref.runFrames(120);
		fast.runFrames(120);
		expect(fast.camera.radius).not.toBe(5);
		expect(fast.camera.radius).toBe(ref.camera.radius);
		expect(fast.camera.alpha).toBe(ref.camera.alpha);
		expect(fast.camera.beta).toBe(ref.camera.beta);
	});

	it("keeps right-button panning identical to the library's", () => {
		const ref = referenceRig();
		const fast = fastRig();
		for (const rig of [ref, fast]) {
			pointer(rig.canvas, "pointerdown", { clientX: 10, clientY: 10, button: 2 });
			pointer(rig.canvas, "pointermove", { clientX: 60, clientY: 40, button: 2 });
			pointer(rig.canvas, "pointerup", { clientX: 60, clientY: 40, button: 2 });
			rig.runFrames(120);
		}
		expect(fast.camera.target.x).not.toBe(0);
		expect({ x: fast.camera.target.x, y: fast.camera.target.y, z: fast.camera.target.z }).toEqual({
			x: ref.camera.target.x,
			y: ref.camera.target.y,
			z: ref.camera.target.z,
		});
		expect(fast.camera.alpha).toBe(ref.camera.alpha);
		expect(fast.camera.beta).toBe(ref.camera.beta);
	});
});

describe("attachFastOrbit cleanup", () => {
	it("removes every canvas listener and every per-frame hook", () => {
		const camera = makeCamera();
		const canvas = new FakeCanvas();
		const sc = makeScene();
		expect(sc.hooks.length).toBe(0);

		const detach = attachFastOrbit(camera, canvas as unknown as HTMLCanvasElement, sc.scene);
		expect(canvas.liveCount()).toBeGreaterThan(0);
		expect(sc.hooks.length).toBeGreaterThan(0);

		detach();
		expect(canvas.liveCount()).toBe(0);
		expect(sc.hooks.length).toBe(0);
	});

	it("does nothing after detaching, and detaching again is harmless", () => {
		const camera = makeCamera();
		const canvas = new FakeCanvas();
		const sc = makeScene();
		const detach = attachFastOrbit(camera, canvas as unknown as HTMLCanvasElement, sc.scene);
		detach();
		detach();

		const before = { alpha: camera.alpha, beta: camera.beta, radius: camera.radius };
		pointer(canvas, "pointerdown", { clientX: 0, clientY: 0 });
		pointer(canvas, "pointermove", { clientX: 200, clientY: 200 });
		pointer(canvas, "pointerup", { clientX: 200, clientY: 200 });
		sc.runFrames(60);
		expect({ alpha: camera.alpha, beta: camera.beta, radius: camera.radius }).toEqual(before);
		expect(sc.hooks.length).toBe(0);
	});

	it("can be attached again after detaching", () => {
		const camera = makeCamera();
		const canvas = new FakeCanvas();
		const sc = makeScene();
		attachFastOrbit(camera, canvas as unknown as HTMLCanvasElement, sc.scene)();
		const detach = attachFastOrbit(camera, canvas as unknown as HTMLCanvasElement, sc.scene);
		expect(sc.hooks.length).toBeGreaterThan(0);
		detach();
		expect(sc.hooks.length).toBe(0);
		expect(canvas.liveCount()).toBe(0);
	});
});
