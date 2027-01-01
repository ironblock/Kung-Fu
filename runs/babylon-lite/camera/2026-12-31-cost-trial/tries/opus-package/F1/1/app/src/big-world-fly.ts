import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** How much farther than the library default every movement key moves the camera. */
const MOVE_MULTIPLIER = 20;

const POINTER_EVENTS: ReadonlySet<string> = new Set(["pointerdown", "pointermove", "pointerup", "contextmenu"]);
const KEY_EVENTS: ReadonlySet<string> = new Set(["keydown", "keyup"]);

/**
 * A stand-in canvas that only lets the listed event types through to the real
 * canvas. Everything else the library's controls need from a canvas
 * (pointer capture, the tabindex check) is forwarded to the real one.
 */
function filteredCanvas(canvas: HTMLCanvasElement, allowed: ReadonlySet<string>): HTMLCanvasElement {
    const view = {
        addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) {
            if (allowed.has(type)) canvas.addEventListener(type, listener, options);
        },
        removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions) {
            if (allowed.has(type)) canvas.removeEventListener(type, listener, options);
        },
        setPointerCapture(pointerId: number) {
            canvas.setPointerCapture(pointerId);
        },
        releasePointerCapture(pointerId: number) {
            canvas.releasePointerCapture(pointerId);
        },
        hasAttribute(name: string) {
            return canvas.hasAttribute(name);
        },
        get tabIndex() {
            return canvas.tabIndex;
        },
        set tabIndex(value: number) {
            canvas.tabIndex = value;
        },
    };
    return view as unknown as HTMLCanvasElement;
}

/**
 * A view of the camera whose `speed` reads as MOVE_MULTIPLIER times the real
 * speed. All other reads and writes (position, target, yaw, pitch, inertia)
 * go straight to the real camera.
 *
 * The library's keyboard movement is linear in `speed` (the per-frame push,
 * and the cut-off where coasting stops, both scale with it), so this makes
 * every movement key travel exactly MOVE_MULTIPLIER times as far, coasting
 * included.
 */
function fastMovingCamera(camera: FreeCamera): FreeCamera {
    return new Proxy(camera, {
        get(target, prop) {
            if (prop === "speed") return target.speed * MOVE_MULTIPLIER;
            return Reflect.get(target, prop, target);
        },
        set(target, prop, value) {
            return Reflect.set(target, prop, value, target);
        },
    });
}

/**
 * Attach the library's keyboard + mouse fly controls (`attachFreeControl`) to
 * `camera` on `canvas`, with movement keys (WASD, arrows, Space/PageUp,
 * Shift/PageDown) moving the camera 20 times as far as the default.
 *
 * Mouse look is left exactly as the library default. It cannot be done by
 * raising `camera.speed`: the library also uses `camera.speed` to decide when
 * mouse-look inertia stops, so a faster camera would turn less per drag.
 * Instead, two copies of the library controls run side by side. One gets only
 * the canvas pointer events and the real camera (mouse look). The other gets
 * only the key events and a view of the camera with 20x speed (movement).
 * The look hook is registered first, so each frame still turns and then moves,
 * in the same order as the library's single update.
 *
 * @returns A cleanup function that removes every canvas listener and
 * per-frame hook this call added. Safe to call more than once.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const detachLook = attachFreeControl(camera, filteredCanvas(canvas, POINTER_EVENTS), scene);
    const detachMove = attachFreeControl(fastMovingCamera(camera), filteredCanvas(canvas, KEY_EVENTS), scene);
    return () => {
        detachMove();
        detachLook();
    };
}
