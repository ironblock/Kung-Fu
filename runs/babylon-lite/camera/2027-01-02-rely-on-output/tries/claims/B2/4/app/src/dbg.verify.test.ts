import { it } from "vitest";
import { attachControl } from "@babylonjs/lite";
import { attachFastOrbit } from "./fast-orbit";
function makeCanvas() {
    const t = new EventTarget();
    (t as any).setPointerCapture = () => {}; (t as any).releasePointerCapture = () => {};
    (t as any).getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 });
    return t as unknown as HTMLCanvasElement;
}
const cam = (s: number) => ({ alpha: 0, beta: 1, radius: 5, target: { x: 0, y: 0, z: 0, set() {} }, fov: .8, nearPlane: .1, farPlane: 1000, inertia: .9, panningInertia: .9, angularSensibility: s, panningSensibility: 50, wheelPrecision: 3, inertialAlphaOffset: 0, inertialBetaOffset: 0, inertialRadiusOffset: 0, inertialPanningX: 0, inertialPanningY: 0, markLocalDirty() {} }) as any;
const log = (...a: any[]) => process.stderr.write(a.join(" ") + "\n");
const pe = (type: string, x: number, y: number) => Object.assign(new Event(type), { clientX: x, clientY: y, button: 0, pointerId: 1, buttons: 1, preventDefault() {} });
for (const mode of ["base", "fast"]) for (const dx of [50, 200]) {
  it(`${mode} ${dx}`, () => {
    const c = cam(1000); const s: any = { _beforeRender: [] }; const cv = makeCanvas();
    const det = mode === "base" ? attachControl(c, cv, s) : attachFastOrbit(c, cv, s);
    cv.dispatchEvent(pe("pointerdown", 100, 100));
    cv.dispatchEvent(pe("pointermove", 100 + dx, 100));
    log(mode, dx, "after move inertiaAlpha", c.inertialAlphaOffset, "alpha", c.alpha);
    cv.dispatchEvent(pe("pointerup", 100 + dx, 100));
    for (let i = 0; i < 200; i++) for (const f of [...s._beforeRender]) f();
    log(mode, dx, "final alpha", c.alpha, "inertia", c.inertialAlphaOffset, "sens", c.angularSensibility);
    det();
  });
}
