import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Hook = (deltaMs: number) => void;

class FakeCanvas extends EventTarget {
	private attrs = new Map<string, string>();
	hasAttribute(name: string): boolean {
		return this.attrs.has(name);
	}
	removeAttribute(name: string): void {
		this.attrs.delete(name);
	}
	get tabIndex(): number {
		return Number(this.attrs.get("tabindex") ?? -1);
	}
	set tabIndex(v: number) {
		this.attrs.set("tabindex", String(v));
	}
	setPointerCapture(): void {}
	releasePointerCapture(): void {}
}

function makeScene(): SceneContext {
	return { _beforeRender: [] as Hook[] } as unknown as SceneContext;
}

function hooksOf(scene: SceneContext): Hook[] {
	return (scene as unknown as { _beforeRender: Hook[] })._beforeRender;
}

function frames(scene: SceneContext, count: number, ms = 16): void {
	for (let i = 0; i < count; i++) for (const h of [...hooksOf(scene)]) h(ms);
}

function key(canvas: FakeCanvas, type: "keydown" | "keyup", code: string): void {
	const e = new Event(type);
	Object.assign(e, { code });
	canvas.dispatchEvent(e);
}

function pointer(canvas: FakeCanvas, type: string, clientX: number, clientY: number): void {
	const e = new Event(type);
	Object.assign(e, { button: 0, pointerId: 1, clientX, clientY });
	canvas.dispatchEvent(e);
}

function angles(cam: FreeCamera): { yaw: number; pitch: number } {
	const c = cam as unknown as { _yaw: number; _pitch: number };
	return { yaw: c._yaw, pitch: c._pitch };
}

function pos(cam: FreeCamera): [number, number, number] {
	return [cam.position.x, cam.position.y, cam.position.z];
}

describe("attachBigWorldFly", () => {
	for (const code of ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "Space", "PageUp", "ShiftLeft", "PageDown"]) {
		it(`moves 20x the library default while ${code} is held`, () => {
			const camRef = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0.3, y: 0.1, z: 1 });
			const camBig = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0.3, y: 0.1, z: 1 });
			const sceneRef = makeScene();
			const sceneBig = makeScene();
			const canvasRef = new FakeCanvas();
			const canvasBig = new FakeCanvas();
			const detachRef = attachFreeControl(camRef, canvasRef as unknown as HTMLCanvasElement, sceneRef);
			const detachBig = attachBigWorldFly(camBig, canvasBig as unknown as HTMLCanvasElement, sceneBig);

			key(canvasRef, "keydown", code);
			key(canvasBig, "keydown", code);
			frames(sceneRef, 30);
			frames(sceneBig, 30);
			key(canvasRef, "keyup", code);
			key(canvasBig, "keyup", code);
			frames(sceneRef, 60);
			frames(sceneBig, 60);

			const [rx, ry, rz] = pos(camRef);
			const [bx, by, bz] = pos(camBig);
			const moved = Math.hypot(rx, ry, rz);
			expect(moved).toBeGreaterThan(0);
			expect(bx).toBeCloseTo(rx * 20, 9);
			expect(by).toBeCloseTo(ry * 20, 9);
			expect(bz).toBeCloseTo(rz * 20, 9);
			// The look direction is preserved: target stays at position + the same forward vector.
			expect(camBig.target.x - bx).toBeCloseTo(camRef.target.x - rx, 9);
			expect(camBig.target.y - by).toBeCloseTo(camRef.target.y - ry, 9);
			expect(camBig.target.z - bz).toBeCloseTo(camRef.target.z - rz, 9);

			detachRef();
			detachBig();
		});
	}

	it("leaves mouse look exactly as the library default", () => {
		const camRef = createFreeCamera({ x: 5, y: 2, z: -3 }, { x: 5, y: 2, z: 7 });
		const camBig = createFreeCamera({ x: 5, y: 2, z: -3 }, { x: 5, y: 2, z: 7 });
		const sceneRef = makeScene();
		const sceneBig = makeScene();
		const canvasRef = new FakeCanvas();
		const canvasBig = new FakeCanvas();
		const detachRef = attachFreeControl(camRef, canvasRef as unknown as HTMLCanvasElement, sceneRef);
		const detachBig = attachBigWorldFly(camBig, canvasBig as unknown as HTMLCanvasElement, sceneBig);

		for (const [c, s] of [[canvasRef, sceneRef], [canvasBig, sceneBig]] as const) {
			pointer(c, "pointerdown", 100, 100);
			pointer(c, "pointermove", 340, 60);
			pointer(c, "pointermove", 410, 200);
			pointer(c, "pointerup", 410, 200);
			frames(s, 300);
		}

		const a = angles(camRef);
		const b = angles(camBig);
		expect(a.yaw).not.toBe(0);
		expect(b.yaw).toBe(a.yaw);
		expect(b.pitch).toBe(a.pitch);
		expect(pos(camBig)).toEqual(pos(camRef));

		detachRef();
		detachBig();
	});

	it("removes its hooks and listeners on cleanup", () => {
		const cam = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
		const scene = makeScene();
		const canvas = new FakeCanvas();
		const before = hooksOf(scene).length;
		const detach = attachBigWorldFly(cam, canvas as unknown as HTMLCanvasElement, scene);
		expect(canvas.hasAttribute("tabindex")).toBe(true);

		detach();
		detach(); // idempotent
		expect(hooksOf(scene).length).toBe(before);
		expect(canvas.hasAttribute("tabindex")).toBe(false);

		key(canvas, "keydown", "KeyW");
		frames(scene, 10);
		expect(pos(cam)).toEqual([0, 0, 0]);
	});
});
