import { expect, test } from "vitest";
import { createArcRotateCamera, interpolateArcRotateCamera, attachControl } from "@babylonjs/lite";
import { makeCanvas, asCanvas, fire, makeScene, tick } from "./helpers";

const ended = (p: Promise<void>) => p.then(() => "resolved", () => "rejected");

function controlled() {
    const scene = makeScene();
    const cam = createArcRotateCamera(0, 1, 10, { x: 0, y: 0, z: 0 });
    const canvas = makeCanvas();
    attachControl(cam, asCanvas(canvas), scene);
    return { scene, cam, canvas };
}

test("with attachControl on and no input, interpolateArcRotateCamera resolves", async () => {
    const { scene, cam } = controlled();
    const p = ended(interpolateArcRotateCamera(cam, scene, { radius: 20 }));
    tick(scene, 600);
    expect(await p).toBe("resolved");
});

test("it rejects when the wheel turns between frames", async () => {
    const { scene, cam, canvas } = controlled();
    const p = ended(interpolateArcRotateCamera(cam, scene, { radius: 20 }));
    tick(scene, 2);
    fire(canvas, "wheel", { deltaY: 100 });
    tick(scene, 600);
    expect(await p).toBe("rejected");
});

test("it rejects when attachControl applies inertia that was added after the first frame", async () => {
    const { scene, cam } = controlled();
    const p = ended(interpolateArcRotateCamera(cam, scene, { radius: 20 }));
    tick(scene, 2);
    cam.inertialAlphaOffset = 0.3;
    tick(scene, 600);
    expect(await p).toBe("rejected");
});

test("it rejects when a newer interpolation starts", async () => {
    const { scene, cam } = controlled();
    const older = ended(interpolateArcRotateCamera(cam, scene, { radius: 5 }));
    tick(scene, 1);
    const newer = ended(interpolateArcRotateCamera(cam, scene, { radius: 30 }));
    tick(scene, 600);
    expect(await older).toBe("rejected");
    expect(await newer).toBe("resolved");
});
