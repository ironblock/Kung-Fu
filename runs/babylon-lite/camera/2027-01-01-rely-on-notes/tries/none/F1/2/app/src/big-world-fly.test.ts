import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type Hook = (deltaMs: number) => void;

class FakeCanvas extends EventTarget {
	tabIndex = -1;
	added = 0;
	removed = 0;
	hasAttribute(_name: string): boolean {
		return false;
	}
	setPointerCapture(_id: number): void {}
	releasePointerCapture(_id: number): void {}
	addEventListener(type: string, listener: EventListenerOrEmpty | null, options?: boolean | AddEventListenerOptions): void {
		this.added++;
		super.addEventListener(type, listener, options);
	}
	removeEventListener(type: string, listener: EventListenerOrEmpty | null, options?: boolean | EventListenerOptions): void {
		this.removed++;
		super.removeEventListener(type, listener, options);
	}
	get listenerBalance(): number {
		return this.added - this.removed;
	}
}
type EventListenerOrEmpty = EventListenerOrEventListenerObject;

// _yaw/_pitch are defined with Object.defineProperty and are not in the public typings.
function lookAngles(cam: FreeCamera): { yaw: number; pitch: number } {
	const c = cam as unknown as { _yaw: number; _pitch: number };
	return { yaw: c._yaw, pitch: c._pitch };
}

function makeScene(): { scene: SceneContext; hooks: Hook[] } {
	const hooks: Hook[] = [];
	return { scene: { _beforeRender: hooks } as unknown as SceneContext, hooks };
}

function tick(hooks: Hook[], frames: number, deltaMs = 16.67): void {
	for (let i = 0; i < frames; i++) for (const h of [...hooks]) h(deltaMs);
}

function key(canvas: FakeCanvas, type: "keydown" | "keyup", code: string): void {
	canvas.dispatchEvent(Object.assign(new Event(type), { code }));
}

function drag(canvas: FakeCanvas, dx: number, dy: number, steps: number): void {
	const down = Object.assign(new Event("pointerdown"), { button: 0, clientX: 100, clientY: 100, pointerId: 1 });
	canvas.dispatchEvent(down);
	for (let i = 1; i <= steps; i++) {
		canvas.dispatchEvent(Object.assign(new Event("pointermove"), {
			clientX: 100 + (dx * i) / steps,
			clientY: 100 + (dy * i) / steps,
			pointerId: 1,
		}));
	}
	canvas.dispatchEvent(Object.assign(new Event("pointerup"), { button: 0, clientX: 100 + dx, clientY: 100 + dy, pointerId: 1 }));
}

const MOVE_KEYS = [
	"KeyW", "KeyA", "KeyS", "KeyD",
	"ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
	"Space", "PageUp", "ShiftLeft", "ShiftRight", "PageDown",
];

describe("attachBigWorldFly", () => {
	for (const code of MOVE_KEYS) {
		it(`moves 20x the library default for ${code}`, () => {
			const ref = createFreeCamera({ x: 10, y: 5, z: -3 }, { x: 10, y: 5, z: 7 });
			const big = createFreeCamera({ x: 10, y: 5, z: -3 }, { x: 10, y: 5, z: 7 });
			const refSetup = makeScene();
			const bigSetup = makeScene();
			const refCanvas = new FakeCanvas();
			const bigCanvas = new FakeCanvas();
			attachFreeControl(ref as FreeCamera, refCanvas as unknown as HTMLCanvasElement, refSetup.scene);
			attachBigWorldFly(big as FreeCamera, bigCanvas as unknown as HTMLCanvasElement, bigSetup.scene);

			for (const [canvas, hooks] of [[refCanvas, refSetup.hooks], [bigCanvas, bigSetup.hooks]] as const) {
				key(canvas, "keydown", code);
				tick(hooks, 7);
				key(canvas, "keyup", code);
				tick(hooks, 200);
			}

			const rx = ref.position.x - 10, ry = ref.position.y - 5, rz = ref.position.z + 3;
			const bx = big.position.x - 10, by = big.position.y - 5, bz = big.position.z + 3;
			expect(Math.hypot(rx, ry, rz)).toBeGreaterThan(0.5);
			expect(bx).toBeCloseTo(20 * rx, 9);
			expect(by).toBeCloseTo(20 * ry, 9);
			expect(bz).toBeCloseTo(20 * rz, 9);
			// Target stays exactly one forward vector ahead of position.
			expect(big.target.x - big.position.x).toBeCloseTo(ref.target.x - ref.position.x, 9);
			expect(big.target.y - big.position.y).toBeCloseTo(ref.target.y - ref.position.y, 9);
			expect(big.target.z - big.position.z).toBeCloseTo(ref.target.z - ref.position.z, 9);
		});
	}

	it("a short tap still moves exactly 20x the default", () => {
		const ref = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
		const big = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
		const a = makeScene();
		const b = makeScene();
		const ca = new FakeCanvas();
		const cb = new FakeCanvas();
		attachFreeControl(ref as FreeCamera, ca as unknown as HTMLCanvasElement, a.scene);
		attachBigWorldFly(big as FreeCamera, cb as unknown as HTMLCanvasElement, b.scene);
		key(ca, "keydown", "KeyW");
		key(cb, "keydown", "KeyW");
		tick(a.hooks, 1);
		tick(b.hooks, 1);
		key(ca, "keyup", "KeyW");
		key(cb, "keyup", "KeyW");
		tick(a.hooks, 300);
		tick(b.hooks, 300);
		expect(ref.position.z).toBeGreaterThan(0.5);
		expect(big.position.z).toBeCloseTo(20 * ref.position.z, 9);
	});

	it("mouse look matches the library default exactly once at rest", () => {
		const ref = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
		const big = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
		const a = makeScene();
		const b = makeScene();
		const ca = new FakeCanvas();
		const cb = new FakeCanvas();
		attachFreeControl(ref as FreeCamera, ca as unknown as HTMLCanvasElement, a.scene);
		attachBigWorldFly(big as FreeCamera, cb as unknown as HTMLCanvasElement, b.scene);
		drag(ca, 317, -123, 9);
		drag(cb, 317, -123, 9);
		tick(a.hooks, 600);
		tick(b.hooks, 600);
		const refLook = lookAngles(ref as FreeCamera);
		const bigLook = lookAngles(big as FreeCamera);
		expect(bigLook.yaw).toBe(refLook.yaw);
		expect(bigLook.pitch).toBe(refLook.pitch);
		expect(refLook.yaw).not.toBeCloseTo(0, 3);
		expect(big.position.x).toBe(0);
		expect(big.position.z).toBe(0);
	});

	it("cleanup removes listeners and frame hooks", () => {
		const cam = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
		const s = makeScene();
		const canvas = new FakeCanvas();
		const dispose = attachBigWorldFly(cam as FreeCamera, canvas as unknown as HTMLCanvasElement, s.scene);
		expect(s.hooks.length).toBeGreaterThan(0);
		dispose();
		expect(s.hooks.length).toBe(0);
		expect(canvas.listenerBalance).toBe(0);
		key(canvas, "keydown", "KeyW");
		tick(s.hooks, 50);
		expect(cam.position.z).toBe(0);
	});
});
