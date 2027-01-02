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
// The eye by the two getters. A view matrix holds the world's rotation, turned over, and the eye by way of it.
const position = (c: Camera) => {
    const p = getCameraPosition(c);
    return [p.x, p.y, p.z];
};
const eyeOfView = (c: Camera) => {
    const v = getViewMatrix(c);
    return [0, 1, 2].map((i) => -(v[4 * i]! * v[12]! + v[4 * i + 1]! * v[13]! + v[4 * i + 2]! * v[14]!));
};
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
        const before = due(c); // from the fields, so that only `read` has read the matrix
        c.target[axis] = 5;
        expect(near(eyeOfView(c), due(c))).toBe(true);
        expect(near(position(c), due(c))).toBe(true);
        expect(isShown(c)).toBe(true);
        expect(near(shown(c), before)).toBe(false);
    }
});

test("the camera makes its own target, and does not watch the object that it was given", () => {
    const passed = { x: 1, y: 2, z: 3 };
    const c = createArcRotateCamera(1, 1, 10, passed);
    passed.x = 5;
    expect(c.target).not.toBe(passed);
    expect(c.target.x).toBe(1);
});

test.each(reads)("after %s, a new object and writes to it wait for a write that changes alpha, beta or radius", (_, read) => {
    for (const key of ["alpha", "beta", "radius"] as const) {
        const c = made();
        read(c);
        const before = due(c); // from the fields, so that only `read` has read the matrix
        c.target = { x: 5, y: 6, z: 7 };
        expect(near(shown(c), before)).toBe(true);
        for (const axis of axes) {
            c.target[axis] += 1;
            expect(near(eyeOfView(c), before)).toBe(true);
            expect(near(position(c), before)).toBe(true);
            expect(near(shown(c), before)).toBe(true);
        }
        c[key] = c[key];
        expect(near(shown(c), before)).toBe(true);
        c[key] += 0.25;
        expect(isShown(c)).toBe(true);
        c.target.x += 1; // one such write does not mend it: the next write to the new object waits again
        expect(isShown(c)).toBe(false);
    }
});

test("a new object shows when nothing was read since the camera's last change", () => {
    const changes: ((c: Camera) => void)[] = [() => {}, (c) => void (c.alpha = 1.2), (c) => void (c.target.x = 2)];
    changes.forEach((change, i) => {
        const c = made();
        if (i > 0) {
            getViewMatrix(c);
        }
        change(c);
        c.target = { x: 5, y: 6, z: 7 };
        expect(isShown(c)).toBe(true);
    });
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
