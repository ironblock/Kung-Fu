import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Hooks = { _beforeRender: Array<(dt: number) => void> };

class FakeCanvas extends EventTarget {
	tabIndex = -1;
	hasAttribute(name: string): boolean {
		return name === "tabindex" && this.tabIndex !== -1;
	}
	setPointerCapture(_id: number): void {}
	releasePointerCapture(_id: number): void {}
	key(type: "keydown" | "keyup", code: string): void {
		const e = new Event(type);
		Object.assign(e, { code });
		this.dispatchEvent(e);
	}
	pointer(type: "pointerdown" | "pointermove" | "pointerup", x: number, y: number, button = 0): void {
		const e = new Event(type);
		Object.assign(e, { clientX: x, clientY: y, button, pointerId: 1 });
		this.dispatchEvent(e);
	}
}

function makeRig(attach: "library" | "big") {
	const canvas = new FakeCanvas();
	const scene = { _beforeRender: [] as Array<(dt: number) => void> } as unknown as SceneContext;
	const camera: FreeCamera = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
	const cleanup =
		attach === "library"
			? attachFreeControl(camera, canvas as unknown as HTMLCanvasElement, scene)
			: attachBigWorldFly(camera, canvas as unknown as HTMLCanvasElement, scene);
	const frame = (dt = 16) => {
		for (const fn of [...(scene as unknown as Hooks)._beforeRender]) fn(dt);
	};
	return { canvas, scene, camera, cleanup, frame };
}

function displacement(keyCodes: string[], frames: number) {
	const lib = makeRig("library");
	const big = makeRig("big");
	for (const rig of [lib, big]) {
		for (const code of keyCodes) rig.canvas.key("keydown", code);
		for (let i = 0; i < frames; i++) rig.frame();
	}
	const d = (r: ReturnType<typeof makeRig>) => ({
		x: r.camera.position.x,
		y: r.camera.position.y,
		z: r.camera.position.z,
	});
	return { lib: d(lib), big: d(big) };
}

describe("attachBigWorldFly", () => {
	const cases: Array<[string, string[]]> = [
		["KeyW", ["KeyW"]],
		["KeyS", ["KeyS"]],
		["KeyA", ["KeyA"]],
		["KeyD", ["KeyD"]],
		["ArrowUp", ["ArrowUp"]],
		["ArrowDown", ["ArrowDown"]],
		["ArrowLeft", ["ArrowLeft"]],
		["ArrowRight", ["ArrowRight"]],
		["Space", ["Space"]],
		["PageUp", ["PageUp"]],
		["ShiftLeft", ["ShiftLeft"]],
		["ShiftRight", ["ShiftRight"]],
		["PageDown", ["PageDown"]],
	];

	for (const [name, codes] of cases) {
		it(`moves 20x the default distance while ${name} is held`, () => {
			const { lib, big } = displacement(codes, 30);
			const libLen = Math.hypot(lib.x, lib.y, lib.z);
			expect(libLen).toBeGreaterThan(0);
			expect(big.x).toBeCloseTo(lib.x * 20, 9);
			expect(big.y).toBeCloseTo(lib.y * 20, 9);
			expect(big.z).toBeCloseTo(lib.z * 20, 9);
		});
	}

	it("leaves mouse look identical to the library once the drag has come to rest", () => {
		const lib = makeRig("library");
		const big = makeRig("big");
		for (const rig of [lib, big]) {
			rig.canvas.pointer("pointerdown", 100, 100);
			rig.canvas.pointer("pointermove", 180, 140);
			rig.canvas.pointer("pointermove", 260, 150);
			rig.canvas.pointer("pointerup", 260, 150);
			for (let i = 0; i < 600; i++) rig.frame();
		}
		expect(big.camera.target.x).toBe(lib.camera.target.x);
		expect(big.camera.target.y).toBe(lib.camera.target.y);
		expect(big.camera.target.z).toBe(lib.camera.target.z);
	});

	it("removes its per-frame update and canvas listeners on cleanup", () => {
		const rig = makeRig("big");
		expect((rig.scene as unknown as Hooks)._beforeRender.length).toBe(1);
		rig.cleanup();
		expect((rig.scene as unknown as Hooks)._beforeRender.length).toBe(0);
		rig.canvas.key("keydown", "KeyW");
		rig.frame();
		expect(rig.camera.position.z).toBe(0);
		rig.canvas.key("keyup", "KeyW");
	});
});
