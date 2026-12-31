import { expect, test } from "vitest";
import { createArcRotateCamera, interpolateArcRotateCamera, attachControl } from "@babylonjs/lite";
import { makeCanvas, asCanvas, fire, pointer, makeScene, tick } from "./helpers";

// How the promise ended. A TypeError is a fault in a program, and not the Error that the note names.
const ended = (p: Promise<void>) => p.then(() => "resolved", (e) => (e instanceof Error && !(e instanceof TypeError) ? "Error" : String(e)));
const camera = () => createArcRotateCamera(0, 1, 10, { x: 0, y: 0, z: 0 });
type Camera = ReturnType<typeof camera>;

test("interpolateArcRotateCamera resolves when nothing else moves the camera", async () => {
    const scene = makeScene();
    const p = ended(interpolateArcRotateCamera(camera(), scene, { radius: 20 }));
    tick(scene, 600);
    expect(await p).toBe("resolved");
});

test.each<[string, (c: Camera) => void]>([
    ["alpha", (c) => void (c.alpha = 0.5)],
    ["beta", (c) => void (c.beta = 0.5)],
    ["radius", (c) => void (c.radius = 3)],
    ["target.x", (c) => void (c.target.x = 1)],
    ["target.y", (c) => void (c.target.y = 1)],
    ["target.z", (c) => void (c.target.z = 1)],
])("it rejects with an Error when a direct write changes %s between frames", async (_, write) => {
    const scene = makeScene();
    const cam = camera();
    const p = ended(interpolateArcRotateCamera(cam, scene, { radius: 20 }));
    tick(scene, 2);
    write(cam);
    tick(scene, 600);
    expect(await p).toBe("Error");
});

test("it rejects when a newer interpolation starts, and the newer one resolves", async () => {
    const scene = makeScene();
    const cam = camera();
    const older = ended(interpolateArcRotateCamera(cam, scene, { radius: 5 }));
    tick(scene, 1);
    const newer = ended(interpolateArcRotateCamera(cam, scene, { radius: 30 }));
    tick(scene, 600);
    expect(await older).toBe("Error");
    expect(await newer).toBe("resolved");
});

test("it zeroes the inertial offsets on its first frame, then rejects on a drag, and resolves without one", async () => {
    for (const drag of [true, false]) {
        const scene = makeScene();
        const cam = camera();
        const canvas = makeCanvas();
        attachControl(cam, asCanvas(canvas), scene);
        const offsets = ["inertialAlphaOffset", "inertialBetaOffset", "inertialRadiusOffset", "inertialPanningX", "inertialPanningY"] as const;
        for (const offset of offsets) {
            cam[offset] = 0.3;
        }
        const p = ended(interpolateArcRotateCamera(cam, scene, { radius: 20 }));
        tick(scene, 1);
        expect(offsets.map((offset) => cam[offset])).toEqual([0, 0, 0, 0, 0]);
        if (drag) {
            fire(canvas, "pointerdown", pointer({ clientX: 0 }));
            fire(canvas, "pointermove", pointer({ clientX: 50 }));
        }
        tick(scene, 600);
        expect(await p).toBe(drag ? "Error" : "resolved");
    }
});
