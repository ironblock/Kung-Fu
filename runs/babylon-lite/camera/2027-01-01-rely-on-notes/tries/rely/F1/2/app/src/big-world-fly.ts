import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/** Movement keys carry the camera this many times farther than the library's default controls. */
const MOVE_SCALE = 20;

type FlyCamera = FreeCamera & { _yaw: number; _pitch: number };
type BeforeRenderHook = (deltaMs: number) => void;

/**
 * Fly controls for a FreeCamera on a large world.
 *
 * This mirrors Babylon Lite 1.39.0's `attachFreeControl` (lib/camera/free-camera-controls.js),
 * as built for the default left-handed entry point that this app imports. The only change is on
 * the movement path: every movement velocity is multiplied by MOVE_SCALE, and the movement cutoff
 * is multiplied by the same factor. Because the whole movement sequence is then scaled uniformly,
 * the distance travelled while a key is held, and the glide after release, are both exactly
 * MOVE_SCALE times the default.
 *
 * Mouse look is untouched: it uses the same drag-to-turn math and the same `speed * 0.001` cutoff
 * as the library, and `camera.speed` is never modified. (Setting a larger `speed` would have
 * changed the look cutoff too, which is why the scaling lives here instead.)
 *
 * Returns a cleanup function that removes the canvas listeners and the per-frame hook.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
    const cam = camera as FlyCamera;
    const hooks = (scene as unknown as { _beforeRender: BeforeRenderHook[] })._beforeRender;

    let cdX = 0;
    let cdY = 0;
    let cdZ = 0;
    let crX = 0;
    let crY = 0;
    let isDragging = false;
    let lastPX = 0;
    let lastPY = 0;
    const keys = new Set<string>();

    function onPointerDown(e: PointerEvent) {
        if (e.button === 0 || e.button === 1 || e.button === 2) {
            canvas.setPointerCapture(e.pointerId);
            isDragging = true;
            lastPX = e.clientX;
            lastPY = e.clientY;
        }
    }

    function onPointerMove(e: PointerEvent) {
        if (!isDragging) return;
        const dx = e.clientX - lastPX;
        const dy = e.clientY - lastPY;
        lastPX = e.clientX;
        lastPY = e.clientY;
        crY += dx / cam.angularSensitivity;
        crX += dy / cam.angularSensitivity;
    }

    function onPointerUp(e: PointerEvent) {
        canvas.releasePointerCapture(e.pointerId);
        isDragging = false;
    }

    function onContextMenu(e: Event) {
        e.preventDefault();
    }

    function onKeyDown(e: KeyboardEvent) {
        keys.add(e.code);
    }

    function onKeyUp(e: KeyboardEvent) {
        keys.delete(e.code);
    }

    function update(deltaMs: number) {
        const dt = Math.max(deltaMs, 1);
        const moveSpeed = MOVE_SCALE * cam.speed * Math.sqrt(dt * dt / 1e5);

        if (keys.has("KeyW") || keys.has("ArrowUp")) cdZ += moveSpeed;
        if (keys.has("KeyS") || keys.has("ArrowDown")) cdZ -= moveSpeed;
        if (keys.has("KeyA") || keys.has("ArrowLeft")) cdX -= moveSpeed;
        if (keys.has("KeyD") || keys.has("ArrowRight")) cdX += moveSpeed;
        if (keys.has("Space") || keys.has("PageUp")) cdY += moveSpeed;
        if (keys.has("ShiftLeft") || keys.has("ShiftRight") || keys.has("PageDown")) cdY -= moveSpeed;

        const hasMovement = cdX !== 0 || cdY !== 0 || cdZ !== 0;
        const hasRotation = crX !== 0 || crY !== 0;

        // Look: identical to the library. Left-handed build, so the yaw sign is not flipped.
        if (hasRotation) {
            cam._yaw += crY;
            cam._pitch -= crX;
            const maxPitch = Math.PI / 2 - 0.01;
            cam._pitch = Math.max(-maxPitch, Math.min(maxPitch, cam._pitch));
        }

        // Movement: same formulas as the library, left-handed branch.
        if (hasMovement) {
            const cosY = Math.cos(cam._yaw);
            const sinY = Math.sin(cam._yaw);
            const cosP = Math.cos(cam._pitch);
            const sinP = Math.sin(cam._pitch);
            cam.position.x += sinY * cosP * cdZ + cosY * cdX;
            cam.position.y += sinP * cdZ + cdY;
            cam.position.z += cosY * cosP * cdZ - sinY * cdX;
        }

        if (hasMovement || hasRotation) {
            const cosY = Math.cos(cam._yaw);
            const sinY = Math.sin(cam._yaw);
            const cosP = Math.cos(cam._pitch);
            cam.target.set(
                cam.position.x + sinY * cosP,
                cam.position.y + Math.sin(cam._pitch),
                cam.position.z + cosY * cosP,
            );
        }

        // Decay. The movement cutoff is scaled with the velocities so the glide is exactly
        // MOVE_SCALE times the default. The look cutoff stays at the library's value.
        const inertia = cam.inertia;
        const moveEpsilon = MOVE_SCALE * cam.speed * 0.001;
        const rotEpsilon = cam.speed * 0.001;
        cdX *= inertia;
        cdY *= inertia;
        cdZ *= inertia;
        crX *= inertia;
        crY *= inertia;
        if (Math.abs(cdX) < moveEpsilon) cdX = 0;
        if (Math.abs(cdY) < moveEpsilon) cdY = 0;
        if (Math.abs(cdZ) < moveEpsilon) cdZ = 0;
        if (Math.abs(crX) < rotEpsilon) crX = 0;
        if (Math.abs(crY) < rotEpsilon) crY = 0;
    }

    hooks.push(update);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("contextmenu", onContextMenu);
    canvas.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("keyup", onKeyUp);
    if (!canvas.hasAttribute("tabindex")) canvas.tabIndex = 0;

    return () => {
        const idx = hooks.indexOf(update);
        if (idx >= 0) hooks.splice(idx, 1);
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerup", onPointerUp);
        canvas.removeEventListener("contextmenu", onContextMenu);
        canvas.removeEventListener("keydown", onKeyDown);
        canvas.removeEventListener("keyup", onKeyUp);
        keys.clear();
    };
}
