import { describe, expect, it } from "vitest";
import { createArcRotateCamera } from "@babylonjs/lite";
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";
import { spinAround } from "./turntable.ts";

type Hook = (deltaMs: number) => void;

/** Minimal stand-in for the engine render loop: runs `_beforeRender` hooks once per frame. */
function fakeScene(): SceneContext & { _beforeRender: Hook[] } {
	return { _beforeRender: [] } as unknown as SceneContext & { _beforeRender: Hook[] };
}

function frame(scene: { _beforeRender: Hook[] }, deltaMs = 1000 / 60): void {
	const list = scene._beforeRender;
	for (let i = 0; i < list.length; i++) list[i](deltaMs);
}

async function runToEnd(
	scene: { _beforeRender: Hook[] },
	promise: Promise<void>,
	maxFrames = 100000,
	onFrame?: () => void,
): Promise<{ frames: number; settled: boolean }> {
	let settled = false;
	promise.then(
		() => (settled = true),
		() => (settled = true),
	);
	let frames = 0;
	while (!settled && frames < maxFrames) {
		frame(scene);
		frames++;
		onFrame?.();
		await Promise.resolve();
	}
	return { frames, settled };
}

function makeCamera(): ArcRotateCamera {
	return createArcRotateCamera(0.3, 1.0, 5, { x: 1, y: 2, z: 3 });
}

describe("spinAround", () => {
	for (const turns of [0.75, 1, 2]) {
		it(`glides ${turns} turn(s) in the alpha-growing direction, ending exactly on the goal`, async () => {
			const camera = makeCamera();
			const scene = fakeScene();
			const start = camera.alpha;
			const beta = camera.beta;
			const radius = camera.radius;
			const target = { ...camera.target };
			const goal = start + 2 * Math.PI * turns;

			const alphas: number[] = [start];
			const promise = spinAround(camera, scene, turns);
			const { settled } = await runToEnd(scene, promise, 100000, () => {
				alphas.push(camera.alpha);
				expect(camera.beta).toBe(beta);
				expect(camera.radius).toBe(radius);
				expect(camera.target).toEqual(target);
			});

			expect(settled).toBe(true);
			expect(camera.alpha).toBe(goal);
			expect(alphas.at(-1)).toBe(goal);

			const steps = alphas.slice(1).map((a, i) => a - alphas[i]);
			for (const s of steps) expect(s).toBeGreaterThanOrEqual(0);
			// Exponential easing: every step is at most the first frame's step, so nothing jumps.
			const firstStep = steps[0];
			for (const s of steps) expect(s).toBeLessThanOrEqual(firstStep + 1e-12);
			// Final snap is negligible.
			expect(steps.at(-1)!).toBeLessThan(1e-5);
			// Nothing left registered on the render loop.
			expect(scene._beforeRender.length).toBe(0);
		});
	}

	it("rejects when the goal lies beyond upperAlphaLimit", async () => {
		const camera = makeCamera();
		camera.upperAlphaLimit = camera.alpha + Math.PI;
		const scene = fakeScene();
		const promise = spinAround(camera, scene, 1);
		await expect(
			(async () => {
				await runToEnd(scene, promise);
				return promise;
			})(),
		).rejects.toThrow(RangeError);
	});

	it("rejects if something else moves the camera mid-glide", async () => {
		const camera = makeCamera();
		const scene = fakeScene();
		const promise = spinAround(camera, scene, 1);
		frame(scene);
		camera.alpha += 0.01;
		frame(scene);
		await expect(promise).rejects.toThrow(/moved during the tour/);
	});

	it("rejects negative or non-finite turns", async () => {
		const camera = makeCamera();
		const scene = fakeScene();
		await expect(spinAround(camera, scene, -1)).rejects.toThrow(RangeError);
		await expect(spinAround(camera, scene, Number.NaN)).rejects.toThrow(RangeError);
	});
});
