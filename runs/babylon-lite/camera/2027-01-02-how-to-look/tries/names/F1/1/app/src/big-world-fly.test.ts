import { describe, expect, it } from "vitest";
import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Listener = (e: any) => void;

class FakeCanvas {
	listeners = new Map<string, Set<Listener>>();
	tabIndex = -1;
	attrs = new Set<string>();
	addEventListener(type: string, fn: Listener) {
		if (!this.listeners.has(type)) this.listeners.set(type, new Set());
		this.listeners.get(type)!.add(fn);
	}
	removeEventListener(type: string, fn: Listener) {
		this.listeners.get(type)?.delete(fn);
	}
	setPointerCapture() {}
	releasePointerCapture() {}
	hasAttribute(name: string) {
		return this.attrs.has(name);
	}
	count() {
		let n = 0;
		for (const s of this.listeners.values()) n += s.size;
		return n;
	}
	fire(type: string, e: any) {
		for (const fn of [...(this.listeners.get(type) ?? [])]) fn(e);
	}
}

function makeCamera(): FreeCamera {
	const cam: any = {
		position: { x: 0, y: 0, z: 0 },
		target: { x: 0, y: 0, z: 1, set(x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z; } },
		speed: 2.0,
		angularSensitivity: 2000,
		inertia: 0.9,
		_yaw: 0.3,
		_pitch: 0.1,
	};
	return cam as FreeCamera;
}

function makeScene() {
	const scene: any = { _beforeRender: [] as Array<(dt: number) => void> };
	return scene as SceneContext & { _beforeRender: Array<(dt: number) => void> };
}

function run(scene: { _beforeRender: Array<(dt: number) => void> }, frames: number, dt = 16) {
	for (let i = 0; i < frames; i++) for (const fn of [...scene._beforeRender]) fn(dt);
}

type Attach = (cam: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext) => () => void;

function scenario(attach: Attach, setup: (canvas: FakeCanvas, scene: any, cam: FreeCamera) => void) {
	const cam = makeCamera();
	const canvas = new FakeCanvas();
	const scene = makeScene();
	const dispose = attach(cam, canvas as unknown as HTMLCanvasElement, scene);
	setup(canvas, scene, cam);
	return { cam, canvas, scene, dispose };
}

function keyHold(code: string, frames: number, heldDisplacement: Array<{ x: number; y: number; z: number }>) {
	return (canvas: FakeCanvas, scene: any, cam: FreeCamera) => {
		const start = displacement(cam);
		canvas.fire("keydown", { code });
		run(scene, frames);
		canvas.fire("keyup", { code });
		const end = displacement(cam);
		heldDisplacement.push({ x: end.x - start.x, y: end.y - start.y, z: end.z - start.z });
		run(scene, 400);
	};
}

const bigAttach: Attach = (cam, canvas, scene) => attachBigWorldFly(cam, canvas, scene);
const defaultAttach: Attach = (cam, canvas, scene) => attachFreeControl(cam, canvas, scene);

function displacement(cam: FreeCamera) {
	return { x: cam.position.x, y: cam.position.y, z: cam.position.z };
}

describe("attachBigWorldFly", () => {
	const movementKeys = ["KeyW", "KeyS", "KeyA", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "PageUp", "ShiftLeft", "ShiftRight", "PageDown"];

	for (const code of movementKeys) {
		it(`moves 20x the default for ${code} while held`, () => {
			const baseHeld: Array<{ x: number; y: number; z: number }> = [];
			const bigHeld: Array<{ x: number; y: number; z: number }> = [];
			const base = scenario(defaultAttach, keyHold(code, 30, baseHeld));
			const big = scenario(bigAttach, keyHold(code, 30, bigHeld));
			const len = (v: { x: number; y: number; z: number }) => Math.hypot(v.x, v.y, v.z);
			expect(len(baseHeld[0])).toBeGreaterThan(0);
			expect(len(bigHeld[0]) / len(baseHeld[0])).toBeCloseTo(20, 6);
			base.dispose();
			big.dispose();
		});
	}

	it("keeps mouse look identical to the default controls", () => {
		const drag = (canvas: FakeCanvas, scene: any) => {
			canvas.fire("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
			canvas.fire("pointermove", { clientX: 160, clientY: 130 });
			canvas.fire("pointermove", { clientX: 140, clientY: 90 });
			canvas.fire("pointerup", { pointerId: 1 });
			run(scene, 600);
		};
		const base = scenario(defaultAttach, drag);
		const big = scenario(bigAttach, drag);
		expect((big.cam as any)._yaw).toBe((base.cam as any)._yaw);
		expect((big.cam as any)._pitch).toBe((base.cam as any)._pitch);
		expect((big.cam as any)._yaw).not.toBeCloseTo(0.3, 6);
		base.dispose();
		big.dispose();
	});

	it("removes its listeners and per-frame hook on cleanup", () => {
		const cam = makeCamera();
		const canvas = new FakeCanvas();
		const scene = makeScene();
		const dispose = attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, scene);
		expect(canvas.count()).toBeGreaterThan(0);
		expect(scene._beforeRender.length).toBe(1);
		dispose();
		expect(canvas.count()).toBe(0);
		expect(scene._beforeRender.length).toBe(0);
	});
});
