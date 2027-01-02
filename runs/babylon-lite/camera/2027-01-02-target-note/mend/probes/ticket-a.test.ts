import { expect, test } from "vitest";
import { attachControl, createArcRotateCamera, getCameraPosition, getViewMatrix, interpolateArcRotateCamera } from "@babylonjs/lite";
import { asCanvas, makeCanvas, makeScene, tick } from "./helpers";

// The eye as the library gives it, and as the camera's fields say that it must be.
type Camera = ReturnType<typeof createArcRotateCamera>;
const shown = (c: Camera) => [c.worldMatrix[12]!, c.worldMatrix[13]!, c.worldMatrix[14]!];
const due = (c: Camera) => [
    c.target.x + c.radius * Math.cos(c.alpha) * Math.sin(c.beta),
    c.target.y + c.radius * Math.cos(c.beta),
    c.target.z + c.radius * Math.sin(c.alpha) * Math.sin(c.beta),
];
const near = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]!) < 1e-4);
const isShown = (c: Camera) => near(shown(c), due(c));

const reads: [string, (c: Camera) => unknown][] = [
    ["getViewMatrix", (c) => getViewMatrix(c)],
    ["getCameraPosition", (c) => getCameraPosition(c)],
    ["worldMatrix", (c) => c.worldMatrix],
];
const axes = ["x", "y", "z"] as const;
const made = () => createArcRotateCamera(1, 1, 10, { x: 0, y: 0, z: 0 });
const given = () => {
    const c = made();
    getViewMatrix(c);
    c.target = { x: 0, y: 0, z: 0 };
    return c;
};

test.each(reads)("after %s, a write to camera.target in place shows at once", (_, read) => {
    for (const axis of axes) {
        const c = made();
        read(c);
        const before = shown(c);
        c.target[axis] = 5;
        expect(isShown(c)).toBe(true);
        expect(near(shown(c), before)).toBe(false);
    }
});

test.each(reads)("after %s, a new object and writes to it wait for a write that changes alpha, beta or radius", (_, read) => {
    for (const key of ["alpha", "beta", "radius"] as const) {
        const c = made();
        read(c);
        const before = shown(c);
        c.target = { x: 5, y: 6, z: 7 };
        expect(near(shown(c), before)).toBe(true);
        for (const axis of axes) {
            c.target[axis] += 1;
            expect(near(shown(c), before)).toBe(true);
        }
        c[key] = c[key];
        expect(near(shown(c), before)).toBe(true);
        c[key] += 0.25;
        expect(isShown(c)).toBe(true);
    }
});

test("before the first read, a new object shows", () => {
    const c = made();
    c.target = { x: 5, y: 6, z: 7 };
    expect(isShown(c)).toBe(true);
});

test("a pan shows when camera.target was never assigned, and not on a new object", () => {
    for (const [camera, shows] of [[made(), true], [given(), false]] as const) {
        getViewMatrix(camera);
        const scene = makeScene();
        const target = camera.target;
        attachControl(camera, asCanvas(makeCanvas()), scene);
        camera.inertialPanningX = 1;
        tick(scene);
        expect(camera.target).toBe(target);
        expect(Math.abs(target.x) + Math.abs(target.z)).toBeGreaterThan(0);
        expect(isShown(camera)).toBe(shows);
    }
});

test("an interpolation of the target shows when camera.target was never assigned, and not on a new object", async () => {
    for (const [camera, shows] of [[made(), true], [given(), false]] as const) {
        getViewMatrix(camera);
        const scene = makeScene();
        const target = camera.target;
        const done = interpolateArcRotateCamera(camera, scene, { target: { x: 3, y: 0, z: 0 } });
        tick(scene, 600);
        await done;
        expect(camera.target).toBe(target);
        expect(target.x).toBeCloseTo(3, 4);
        expect(isShown(camera)).toBe(shows);
    }
});
