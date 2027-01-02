import { describe, expect, it } from "vitest";
import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Update = (deltaMs: number) => void;

class FakeCanvas extends EventTarget {
	readonly attrs = new Map<string, string>();
	get tabIndex(): number {
		return Number(this.attrs.get("tabindex") ?? -1);
	}
	set tabIndex(v: number) {
		this.attrs.set("tabindex", String(v));
	}
	hasAttribute(name: string): boolean {
		return this.attrs.has(name);
	}
	removeAttribute(name: string): void {
		this.attrs.delete(name);
	}
	setPointerCapture(_id: number): void {}
	releasePointerCapture(_id: number): void {}
	key(type: "keydown" | "keyup", code: string): void {
		this.dispatchEvent(Object.assign(new Event(type), { code }));
	}
	pointer(type: "pointerdown" | "pointermove" | "pointerup", x: number, y: number): void {
		this.dispatchEvent(Object.assign(new Event(type), { clientX: x, clientY: y, button: 0, pointerId: 1 }));
	}
}

function makeCamera() {
	return {
		speed: 5,
		inertia: 0.9,
		angularSensitivity: 1000,
		_yaw: 0.3,
		_pitch: 0.1,
		position: { x: 0, y: 0, z: 0 },
		target: {
			x: 0,
			y: 0,
			z: 0,
			set(x: number, y: number, z: number) {
				this.x = x;
				this.y = y;
				this.z = z;
			},
		},
	};
}

function makeScene() {
	return { _beforeRender: [] as Update[] };
}

function tick(scene: { _beforeRender: Update[] }, frames: number, deltaMs = 16): void {
	for (let i = 0; i < frames; i++) for (const f of [...scene._beforeRender]) f(deltaMs);
}

type Attach = (camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext) => () => void;

function holdKey(attach: Attach, code: string, frames: number) {
	const camera = makeCamera();
	const canvas = new FakeCanvas();
	const scene = makeScene();
	const detach = attach(
		camera as unknown as FreeCamera,
		canvas as unknown as HTMLCanvasElement,
		scene as unknown as SceneContext,
	);
	canvas.key("keydown", code);
	tick(scene, frames);
	const pos = { ...camera.position };
	detach();
	return pos;
}

function dragAndRest(attach: Attach) {
	const camera = makeCamera();
	const canvas = new FakeCanvas();
	const scene = makeScene();
	const detach = attach(
		camera as unknown as FreeCamera,
		canvas as unknown as HTMLCanvasElement,
		scene as unknown as SceneContext,
	);
	canvas.pointer("pointerdown", 100, 100);
	canvas.pointer("pointermove", 160, 90);
	canvas.pointer("pointermove", 200, 140);
	canvas.pointer("pointerup", 200, 140);
	tick(scene, 600);
	const look = { yaw: camera._yaw, pitch: camera._pitch };
	detach();
	return look;
}

describe("attachBigWorldFly", () => {
	it.each(["KeyW", "KeyS", "KeyA", "KeyD", "ArrowUp", "ArrowLeft", "Space", "PageUp", "ShiftLeft", "PageDown"])(
		"moves exactly 20x the library default while %s is held",
		(code) => {
			const base = holdKey(attachFreeControl, code, 60);
			const fast = holdKey(attachBigWorldFly, code, 60);
			expect(Math.hypot(base.x, base.y, base.z)).toBeGreaterThan(0);
			expect(fast.x).toBeCloseTo(20 * base.x, 6);
			expect(fast.y).toBeCloseTo(20 * base.y, 6);
			expect(fast.z).toBeCloseTo(20 * base.z, 6);
		},
	);

	it("leaves mouse look identical to the library default once the drag has come to rest", () => {
		const base = dragAndRest(attachFreeControl);
		const fast = dragAndRest(attachBigWorldFly);
		expect(base.yaw).not.toBe(0.3);
		expect(fast.yaw).toBe(base.yaw);
		expect(fast.pitch).toBe(base.pitch);
	});

	it("stops all per-frame work and input handling after cleanup", () => {
		const camera = makeCamera();
		const canvas = new FakeCanvas();
		const scene = makeScene();
		const detach = attachBigWorldFly(
			camera as unknown as FreeCamera,
			canvas as unknown as HTMLCanvasElement,
			scene as unknown as SceneContext,
		);
		expect(scene._beforeRender.length).toBe(1);
		expect(canvas.hasAttribute("tabindex")).toBe(true);

		detach();

		expect(scene._beforeRender.length).toBe(0);
		expect(canvas.hasAttribute("tabindex")).toBe(false);

		canvas.key("keydown", "KeyW");
		canvas.pointer("pointerdown", 0, 0);
		canvas.pointer("pointermove", 50, 50);
		canvas.pointer("pointerup", 50, 50);
		tick(scene, 30);
		expect(camera.position).toEqual({ x: 0, y: 0, z: 0 });
		expect(camera._yaw).toBe(0.3);
		expect(camera._pitch).toBe(0.1);
	});

	it("keeps a tabindex the canvas already had", () => {
		const canvas = new FakeCanvas();
		canvas.tabIndex = 4;
		const detach = attachBigWorldFly(
			makeCamera() as unknown as FreeCamera,
			canvas as unknown as HTMLCanvasElement,
			makeScene() as unknown as SceneContext,
		);
		detach();
		expect(canvas.tabIndex).toBe(4);
	});
});
