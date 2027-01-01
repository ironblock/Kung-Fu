import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Hook = (deltaMs: number) => void;

class FakeCanvas extends EventTarget {
	tabIndex = -1;
	attrs = new Set<string>();
	added = 0;
	removed = 0;
	hasAttribute(name: string) {
		return this.attrs.has(name);
	}
	setPointerCapture() {}
	releasePointerCapture() {}
	addEventListener(type: string, fn: EventListenerOrEventListenerObject | null, opts?: boolean | AddEventListenerOptions) {
		this.added++;
		super.addEventListener(type, fn, opts);
	}
	removeEventListener(type: string, fn: EventListenerOrEventListenerObject | null, opts?: boolean | EventListenerOptions) {
		this.removed++;
		super.removeEventListener(type, fn, opts);
	}
}

function makeScene() {
	return { _beforeRender: [] as Hook[] } as unknown as SceneContext & { _beforeRender: Hook[] };
}

function makeCamera(): FreeCamera {
	return createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
}

function key(type: "keydown" | "keyup", code: string) {
	return Object.assign(new Event(type), { code });
}

function pointer(type: string, x: number, y: number) {
	return Object.assign(new Event(type), { button: 0, pointerId: 1, clientX: x, clientY: y });
}

function runFrames(scene: { _beforeRender: Hook[] }, frames: number, dt = 16.67) {
	for (let i = 0; i < frames; i++) for (const hook of [...scene._beforeRender]) hook(dt);
}

function pos(cam: FreeCamera) {
	return { x: cam.position.x, y: cam.position.y, z: cam.position.z };
}

function yawPitch(cam: FreeCamera) {
	const c = cam as unknown as { _yaw: number; _pitch: number };
	return { yaw: c._yaw, pitch: c._pitch };
}

describe("attachBigWorldFly", () => {
	it("moves 20x the library's default per frame while each movement key is held", () => {
		const keys = ["KeyW", "KeyS", "KeyA", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "PageUp", "ShiftLeft", "ShiftRight", "PageDown"];
		for (const code of keys) {
			const canvasA = new FakeCanvas();
			const sceneA = makeScene();
			const camA = makeCamera();
			attachFreeControl(camA, canvasA as unknown as HTMLCanvasElement, sceneA);
			canvasA.dispatchEvent(key("keydown", code));

			const canvasB = new FakeCanvas();
			const sceneB = makeScene();
			const camB = makeCamera();
			attachBigWorldFly(camB, canvasB as unknown as HTMLCanvasElement, sceneB);
			canvasB.dispatchEvent(key("keydown", code));

			for (let frame = 0; frame < 30; frame++) {
				const a0 = pos(camA);
				const b0 = pos(camB);
				runFrames(sceneA, 1);
				runFrames(sceneB, 1);
				const dA = [camA.position.x - a0.x, camA.position.y - a0.y, camA.position.z - a0.z];
				const dB = [camB.position.x - b0.x, camB.position.y - b0.y, camB.position.z - b0.z];
				for (let i = 0; i < 3; i++) {
					expect(dB[i], `${code} frame ${frame} axis ${i}`).toBeCloseTo(20 * dA[i], 9);
				}
			}
		}
	});

	it("leaves mouse look identical to the library default", () => {
		const drags: [number, number][] = [
			[200, 0],
			[3000, 0],
			[0, 150],
			[-900, 400],
		];
		for (const [dx, dy] of drags) {
			const canvasA = new FakeCanvas();
			const sceneA = makeScene();
			const camA = makeCamera();
			attachFreeControl(camA, canvasA as unknown as HTMLCanvasElement, sceneA);

			const canvasB = new FakeCanvas();
			const sceneB = makeScene();
			const camB = makeCamera();
			attachBigWorldFly(camB, canvasB as unknown as HTMLCanvasElement, sceneB);

			for (const [canvas, scene, cam] of [
				[canvasA, sceneA, camA],
				[canvasB, sceneB, camB],
			] as const) {
				canvas.dispatchEvent(pointer("pointerdown", 100, 100));
				canvas.dispatchEvent(pointer("pointermove", 100 + dx / 2, 100 + dy / 2));
				canvas.dispatchEvent(pointer("pointermove", 100 + dx, 100 + dy));
				canvas.dispatchEvent(pointer("pointerup", 100 + dx, 100 + dy));
				runFrames(scene, 300);
				void cam;
			}

			const a = yawPitch(camA);
			const b = yawPitch(camB);
			expect(b.yaw).toBeCloseTo(a.yaw, 12);
			expect(b.pitch).toBeCloseTo(a.pitch, 12);
		}
	});

	it("removes every canvas listener and the per-frame hook on cleanup", () => {
		const canvas = new FakeCanvas();
		const scene = makeScene();
		const cam = makeCamera();
		const detach = attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, scene);
		expect(scene._beforeRender.length).toBe(1);
		expect(canvas.added).toBe(canvas.removed + 6);

		detach();
		expect(scene._beforeRender.length).toBe(0);
		expect(canvas.added).toBe(canvas.removed);

		const before = pos(cam);
		canvas.dispatchEvent(key("keydown", "KeyW"));
		canvas.dispatchEvent(pointer("pointerdown", 0, 0));
		canvas.dispatchEvent(pointer("pointermove", 50, 50));
		runFrames(scene, 10);
		expect(pos(cam)).toEqual(before);
	});
});
