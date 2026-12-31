import { expect, test } from "vitest";
import { createArcRotateCamera, interpolateArcRotateCamera, attachControl } from "@babylonjs/lite";
import { makeCanvas, asCanvas, fire, pointer, makeScene, tick } from "./helpers";

// How the promise ended. A TypeError is a fault in a program, and not the Error that the note names.
const ended = (p: Promise<void>) => p.then(() => "resolved", (e) => (e instanceof Error && !(e instanceof TypeError) ? "Error" : String(e)));

function controlled() {
    const scene = makeScene();
    const cam = createArcRotateCamera(0, 1, 10, { x: 0, y: 0, z: 0 });
    const canvas = makeCanvas();
    attachControl(cam, asCanvas(canvas), scene);
    return { scene, cam, canvas };
}
type Controlled = ReturnType<typeof controlled>;

const drag = (canvas: Controlled["canvas"], button: number, to: object) => {
    const held = { button, buttons: button === 2 ? 2 : 1 };
    fire(canvas, "pointerdown", pointer(held));
    fire(canvas, "pointermove", pointer({ ...held, ...to }));
};

test("with attachControl on and no input, interpolateArcRotateCamera resolves", async () => {
    const { scene, cam } = controlled();
    const p = ended(interpolateArcRotateCamera(cam, scene, { radius: 20 }));
    tick(scene, 600);
    expect(await p).toBe("resolved");
});

test.each<[string, (c: Controlled) => void]>([
    ["a sideways drag, which changes alpha", ({ canvas }) => drag(canvas, 0, { clientX: 50 })],
    ["a drag up or down, which changes beta", ({ canvas }) => drag(canvas, 0, { clientY: 50 })],
    ["the wheel, which changes radius", ({ canvas }) => fire(canvas, "wheel", { deltaY: 100 })],
    ["a drag with the second button, which changes target", ({ canvas }) => drag(canvas, 2, { clientX: 50 })],
    ["inertia that attachControl applies", ({ cam }) => void (cam.inertialAlphaOffset = 0.3)],
])("it rejects with an Error on %s", async (_, input) => {
    const all = controlled();
    const p = ended(interpolateArcRotateCamera(all.cam, all.scene, { radius: 20 }));
    tick(all.scene, 2);
    input(all);
    tick(all.scene, 600);
    expect(await p).toBe("Error");
});

test("it rejects when a newer interpolation starts", async () => {
    const { scene, cam } = controlled();
    const older = ended(interpolateArcRotateCamera(cam, scene, { radius: 5 }));
    tick(scene, 1);
    const newer = ended(interpolateArcRotateCamera(cam, scene, { radius: 30 }));
    tick(scene, 600);
    expect(await older).toBe("Error");
    expect(await newer).toBe("resolved");
});
