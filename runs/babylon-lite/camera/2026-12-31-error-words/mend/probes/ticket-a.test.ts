import { expect, test } from "vitest";
import { createArcRotateCamera, interpolateArcRotateCamera, attachControl } from "@babylonjs/lite";
import { makeCanvas, asCanvas, fire, pointer, makeScene, tick } from "./helpers";

const ended = (p: Promise<void>) => p.then(() => "resolved", () => "rejected");
const camera = () => createArcRotateCamera(0, 1, 10, { x: 0, y: 0, z: 0 });

test("interpolateArcRotateCamera resolves when nothing else moves the camera", async () => {
    const scene = makeScene();
    const p = ended(interpolateArcRotateCamera(camera(), scene, { radius: 20 }));
    tick(scene, 600);
    expect(await p).toBe("resolved");
});

test("it rejects when a direct write changes alpha, beta, radius or target between frames", async () => {
    const writes = [
        (c: ReturnType<typeof camera>) => (c.alpha = 0.5),
        (c: ReturnType<typeof camera>) => (c.beta = 0.5),
        (c: ReturnType<typeof camera>) => (c.radius = 3),
        (c: ReturnType<typeof camera>) => (c.target.x = 1),
    ];
    for (const write of writes) {
        const scene = makeScene();
        const cam = camera();
        const p = ended(interpolateArcRotateCamera(cam, scene, { radius: 20 }));
        tick(scene, 2);
        write(cam);
        tick(scene, 600);
        expect(await p).toBe("rejected");
    }
});

test("it rejects when a newer interpolation starts, and the newer one resolves", async () => {
    const scene = makeScene();
    const cam = camera();
    const older = ended(interpolateArcRotateCamera(cam, scene, { radius: 5 }));
    tick(scene, 1);
    const newer = ended(interpolateArcRotateCamera(cam, scene, { radius: 30 }));
    tick(scene, 600);
    expect(await older).toBe("rejected");
    expect(await newer).toBe("resolved");
});

test("it zeroes leftover inertia on its first frame, and rejects on a drag after that", async () => {
    const scene = makeScene();
    const cam = camera();
    const canvas = makeCanvas();
    attachControl(cam, asCanvas(canvas), scene);
    cam.inertialAlphaOffset = 0.3;
    const p = ended(interpolateArcRotateCamera(cam, scene, { radius: 20 }));
    tick(scene, 1);
    expect(cam.inertialAlphaOffset).toBe(0);
    fire(canvas, "pointerdown", pointer({ clientX: 0 }));
    fire(canvas, "pointermove", pointer({ clientX: 50 }));
    tick(scene, 600);
    expect(await p).toBe("rejected");
});
