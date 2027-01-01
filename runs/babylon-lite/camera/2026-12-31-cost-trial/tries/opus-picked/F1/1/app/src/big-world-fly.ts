import { attachFreeControl } from "@babylonjs/lite";
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** How many times farther the movement keys fly than the library's default controls. */
const MOVE_MULTIPLIER = 20;

const LOOK_EVENTS = new Set(["pointerdown", "pointermove", "pointerup", "contextmenu"]);
const KEY_EVENTS = new Set(["keydown", "keyup"]);

/**
 * A stand-in canvas that only lets `attachFreeControl` listen to some event types.
 * Everything else the library touches (pointer capture, tabindex) goes to the real canvas.
 */
function filteredCanvas(canvas: HTMLCanvasElement, allowed: Set<string>): HTMLCanvasElement {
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
 * Attach the library's free-camera fly controls, with the movement keys flying
 * MOVE_MULTIPLIER times as far and mouse look left exactly as the library's default.
 *
 * Why two controllers instead of just raising `camera.speed`: in 1.39.0 `attachFreeControl`
 * uses `camera.speed * 0.001` as the cut-off for BOTH movement and look inertia, so a
 * bigger speed would also cut the look glide short and change how far a drag turns.
 *
 * - The look controller is the stock `attachFreeControl` on the real camera, but it only
 *   sees pointer events, so it never moves the camera.
 * - The move controller is the stock `attachFreeControl` on a view of the camera whose
 *   `speed` reads as MOVE_MULTIPLIER x the real one, and it only sees key events, so it
 *   never turns the camera. Its per-frame push and its stop threshold both scale with
 *   speed, so the whole movement (held and glide) is exactly MOVE_MULTIPLIER x the default.
 *
 * The look hook is registered first, so each frame turns before it moves, like the default.
 * Returns a function that removes all listeners and both per-frame hooks.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const detachLook = attachFreeControl(camera, filteredCanvas(canvas, LOOK_EVENTS), scene);

    // Everything except `speed` (position, target, yaw, pitch, inertia, ...) is read from and
    // written to the real camera through the prototype chain. `speed` follows live changes.
    const fastCamera = Object.create(camera, {
        speed: {
            get: () => camera.speed * MOVE_MULTIPLIER,
            enumerable: true,
        },
    }) as FreeCamera;
    const detachMove = attachFreeControl(fastCamera, filteredCanvas(canvas, KEY_EVENTS), scene);

    let detached = false;
    return () => {
        if (detached) return;
        detached = true;
        detachMove();
        detachLook();
    };
}
