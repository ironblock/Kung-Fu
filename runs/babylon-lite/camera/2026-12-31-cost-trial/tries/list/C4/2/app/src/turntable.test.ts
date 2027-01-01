import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { SceneContext } from "@babylonjs/lite";
import { spinAround } from "./turntable";

// Minimal stand-in for a scene: only the render-loop list that runFrameInterpolation uses.
function fakeScene() {
	const beforeRender: Array<(deltaMs: number) => void> = [];
	const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
	const frame = (deltaMs = 1000 / 60) => {
		for (const callback of [...beforeRender]) callback(deltaMs);
	};
	return { scene, frame, beforeRender };
}

function fakeRunning(scene: SceneContext): boolean {
	return (scene as unknown as { _beforeRender: unknown[] })._beforeRender.length > 0;
}

function makeCamera(alpha = 0.3) {
	return createArcRotateCamera(alpha, 1.1, 5, { x: 1, y: 2, z: 3 });
}

describe("spinAround", () => {
	for (const turns of [0.75, 1, 2]) {
		it(`spins ${turns} turn(s) to start + 2π·turns, in the growing-alpha direction`, async () => {
			const camera = makeCamera(0.3);
			const { scene, frame } = fakeScene();
			const start = camera.alpha;
			const beta = camera.beta;
			const radius = camera.radius;
			const target = { ...camera.target };

			const promise = spinAround(camera, scene, turns);

			let previous = camera.alpha;
			let maxStep = 0;
			let frames = 0;
			while (frames < 100000 && fakeRunning(scene)) {
				frame();
				const step = camera.alpha - previous;
				expect(step).toBeGreaterThanOrEqual(0);
				maxStep = Math.max(maxStep, step);
				previous = camera.alpha;
				frames++;
			}
			await promise;

			expect(camera.alpha).toBe(start + 2 * Math.PI * turns);
			expect(camera.beta).toBe(beta);
			expect(camera.radius).toBe(radius);
			expect(camera.target).toEqual(target);
			// No single-frame jump bigger than the eased step from the start (first frame ~10.9% of the
			// remaining distance). With a 2-turn total this is well under a full turn.
			expect(maxStep).toBeLessThan(Math.PI / 2);
		});
	}

	it("leaves no render-loop callback behind after it finishes", async () => {
		const camera = makeCamera();
		const beforeRender: Array<(deltaMs: number) => void> = [];
		const scene = { _beforeRender: beforeRender } as unknown as SceneContext;
		const promise = spinAround(camera, scene, 1);
		for (let i = 0; i < 100000 && beforeRender.length > 0; i++) {
			for (const cb of [...beforeRender]) cb(1000 / 60);
		}
		await promise;
		expect(beforeRender.length).toBe(0);
	});

	it("rejects if something else moves the camera during the spin", async () => {
		const camera = makeCamera();
		const { scene, frame } = fakeScene();
		const promise = spinAround(camera, scene, 1);
		frame();
		camera.radius = camera.radius + 1;
		frame();
		await expect(promise).rejects.toThrow(/moved by something else/);
	});

	it("rejects negative or non-finite turns", async () => {
		const camera = makeCamera();
		const { scene } = fakeScene();
		await expect(spinAround(camera, scene, -1)).rejects.toBeInstanceOf(RangeError);
		await expect(spinAround(camera, scene, Number.NaN)).rejects.toBeInstanceOf(RangeError);
	});
});
