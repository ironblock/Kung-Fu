import { describe, expect, it } from "vitest";
import { attachFreeControl, createFreeCamera } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";
import { attachBigWorldFly } from "./big-world-fly";

type FrameHook = (deltaMs: number) => void;

/** Canvas stand-in that counts listeners and keeps tabindex as an attribute. */
class FakeCanvas extends EventTarget {
	attrs = new Map<string, string>();
	listenerCount = 0;

	hasAttribute(name: string): boolean {
		return this.attrs.has(name);
	}
	getAttribute(name: string): string | null {
		return this.attrs.get(name) ?? null;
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
	addEventListener(type: string, listener: EventListenerOrEventListenerObject | null, options?: boolean | AddEventListenerOptions): void {
		this.listenerCount++;
		super.addEventListener(type, listener, options);
	}
	removeEventListener(type: string, listener: EventListenerOrEventListenerObject | null, options?: boolean | EventListenerOptions): void {
		this.listenerCount--;
		super.removeEventListener(type, listener, options);
	}
}

function makeScene(): { scene: SceneContext; hooks: FrameHook[] } {
	const hooks: FrameHook[] = [];
	const scene = { _beforeRender: hooks } as unknown as SceneContext;
	return { scene, hooks };
}

function runFrame(hooks: FrameHook[], deltaMs: number): void {
	for (const cb of hooks) cb(deltaMs);
}

function fire(target: EventTarget, type: string, props: Record<string, unknown>): void {
	const e = new Event(type);
	Object.assign(e, props);
	target.dispatchEvent(e);
}

function keyDown(canvas: FakeCanvas, code: string): void {
	fire(canvas, "keydown", { code });
}
function keyUp(canvas: FakeCanvas, code: string): void {
	fire(canvas, "keyup", { code });
}
function drag(canvas: FakeCanvas, dx: number, dy: number): void {
	fire(canvas, "pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
	fire(canvas, "pointermove", { clientX: 100 + dx, clientY: 100 + dy });
	fire(canvas, "pointerup", { pointerId: 1 });
}

/** Two identical cameras: one driven by the library alone, one by attachBigWorldFly. */
function makePair(): {
	ref: { camera: FreeCamera; canvas: FakeCanvas; hooks: FrameHook[]; detach: () => void };
	big: { camera: FreeCamera; canvas: FakeCanvas; hooks: FrameHook[]; detach: () => void };
} {
	const mk = (kind: "ref" | "big") => {
		const { scene, hooks } = makeScene();
		const camera = createFreeCamera({ x: 10, y: 5, z: -20 }, { x: 10, y: 5, z: 0 });
		const canvas = new FakeCanvas();
		const detach = kind === "ref" ? attachFreeControl(camera, canvas as unknown as HTMLCanvasElement, scene) : attachBigWorldFly(camera, canvas as unknown as HTMLCanvasElement, scene);
		return { camera, canvas, hooks, detach };
	};
	return { ref: mk("ref"), big: mk("big") };
}

const MOVE_KEYS = ["KeyW", "KeyS", "KeyA", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "PageUp", "ShiftLeft", "ShiftRight", "PageDown"];

describe("attachBigWorldFly", () => {
	for (const code of MOVE_KEYS) {
		it(`moves 20x the library per frame while ${code} is held and while it coasts`, () => {
			const { ref, big } = makePair();
			keyDown(ref.canvas, code);
			keyDown(big.canvas, code);
			const frames = [16, 16, 7, 33, 0, 16, 16, 16, 16, 16, 16, 16];
			for (const dt of frames) {
				const rb = { x: ref.camera.position.x, y: ref.camera.position.y, z: ref.camera.position.z };
				const bb = { x: big.camera.position.x, y: big.camera.position.y, z: big.camera.position.z };
				runFrame(ref.hooks, dt);
				runFrame(big.hooks, dt);
				const rd = [ref.camera.position.x - rb.x, ref.camera.position.y - rb.y, ref.camera.position.z - rb.z];
				const bd = [big.camera.position.x - bb.x, big.camera.position.y - bb.y, big.camera.position.z - bb.z];
				for (let i = 0; i < 3; i++) {
					expect(bd[i]).toBeCloseTo(rd[i] * 20, 9);
				}
			}
			// The camera really moved for this key.
			expect(Math.hypot(big.camera.position.x - 10, big.camera.position.y - 5, big.camera.position.z + 20)).toBeGreaterThan(0);
			// Target stays exactly one view-direction ahead of position, as in the library.
			const refFwd = [ref.camera.target.x - ref.camera.position.x, ref.camera.target.y - ref.camera.position.y, ref.camera.target.z - ref.camera.position.z];
			const bigFwd = [big.camera.target.x - big.camera.position.x, big.camera.target.y - big.camera.position.y, big.camera.target.z - big.camera.position.z];
			for (let i = 0; i < 3; i++) expect(bigFwd[i]).toBeCloseTo(refFwd[i], 9);
			ref.detach();
			big.detach();
		});
	}

	it("leaves mouse look exactly as the library's, including after the drag comes to rest", () => {
		const { ref, big } = makePair();
		for (const [dx, dy] of [
			[300, -120],
			[-45, 80],
			[2500, 0],
		] as const) {
			drag(ref.canvas, dx, dy);
			drag(big.canvas, dx, dy);
			for (let i = 0; i < 400; i++) {
				runFrame(ref.hooks, 16);
				runFrame(big.hooks, 16);
			}
			expect(big.camera._yaw).toBe(ref.camera._yaw);
			expect(big.camera._pitch).toBe(ref.camera._pitch);
		}
		// Rotation with a key held: the view still matches the library's.
		keyDown(ref.canvas, "KeyW");
		keyDown(big.canvas, "KeyW");
		drag(ref.canvas, 150, 40);
		drag(big.canvas, 150, 40);
		for (let i = 0; i < 200; i++) {
			runFrame(ref.hooks, 16);
			runFrame(big.hooks, 16);
		}
		expect(big.camera._yaw).toBe(ref.camera._yaw);
		expect(big.camera._pitch).toBe(ref.camera._pitch);
		expect(big.camera.speed).toBe(ref.camera.speed);
		expect(big.camera.inertia).toBe(ref.camera.inertia);
		ref.detach();
		big.detach();
	});

	it("removes its listeners, frame hooks, and tabindex on cleanup", () => {
		const { scene, hooks } = makeScene();
		const camera = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
		const canvas = new FakeCanvas();
		expect(canvas.hasAttribute("tabindex")).toBe(false);
		const detach = attachBigWorldFly(camera, canvas as unknown as HTMLCanvasElement, scene);
		expect(canvas.listenerCount).toBeGreaterThan(0);
		expect(hooks.length).toBe(3);
		expect(canvas.hasAttribute("tabindex")).toBe(true);

		detach();
		expect(canvas.listenerCount).toBe(0);
		expect(hooks.length).toBe(0);
		expect(canvas.hasAttribute("tabindex")).toBe(false);

		// Nothing moves after cleanup, and a second cleanup is harmless.
		keyDown(canvas, "KeyW");
		runFrame(hooks, 16);
		expect(camera.position.z).toBe(0);
		expect(() => detach()).not.toThrow();
	});

	it("keeps a tabindex the canvas already had", () => {
		const { scene } = makeScene();
		const camera = createFreeCamera({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
		const canvas = new FakeCanvas();
		canvas.tabIndex = 3;
		const detach = attachBigWorldFly(camera, canvas as unknown as HTMLCanvasElement, scene);
		detach();
		expect(canvas.getAttribute("tabindex")).toBe("3");
	});
});
