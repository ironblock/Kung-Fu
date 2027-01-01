import type { FreeCamera, SceneContext } from "@babylonjs/lite";

/**
 * Fly controls for large worlds.
 *
 * This mirrors the library's `attachFreeControl` (node_modules/@babylonjs/lite,
 * lib/camera/free-camera-controls.js) one-to-one, with a single change: the movement
 * increments and their decay cutoff are multiplied by {@link FLY_SPEED_MULTIPLIER}.
 * Because the movement recurrence is linear, every movement velocity is exactly that
 * multiple of the library's velocity, so the camera travels exactly that many times
 * as far, both while a key is held and while it coasts to rest after release.
 *
 * Mouse look is the library's code unchanged: same drag-to-angle scale, same
 * `camera.speed * 0.001` rotation cutoff, so a drag turns the camera by the same
 * total amount once it comes to rest.
 */

/** Multiplier applied to every movement key (W/A/S/D, arrows, rise/sink keys). */
const FLY_SPEED_MULTIPLIER = 20;

/** Minimal shape of the scene's per-frame callback list (the library's own controls use it too). */
type BeforeRenderList = Array<(deltaMs: number) => void>;

/** Yaw/pitch are stored on FreeCamera at runtime but are not part of its public typings. */
type FreeCameraAngles = FreeCamera & { _yaw: number; _pitch: number };

/**
 * Attach the library's keyboard and mouse fly controls to `camera` on `canvas`, with every
 * movement key moving the camera {@link FLY_SPEED_MULTIPLIER} times as far.
 *
 * @returns A cleanup function that removes all canvas listeners and the per-frame update.
 *   Safe to call more than once.
 */
export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void {
  const cam = camera as FreeCameraAngles;

  // Velocity accumulators for movement (camera-local) and mouse rotation.
  let cdX = 0;
  let cdY = 0;
  let cdZ = 0;
  let crX = 0;
  let crY = 0;

  let isDragging = false;
  let lastPX = 0;
  let lastPY = 0;
  const keys = new Set<string>();

  function onPointerDown(e: PointerEvent): void {
    if (e.button === 0 || e.button === 1 || e.button === 2) {
      canvas.setPointerCapture(e.pointerId);
      isDragging = true;
      lastPX = e.clientX;
      lastPY = e.clientY;
    }
  }

  function onPointerMove(e: PointerEvent): void {
    if (!isDragging) return;
    const dx = e.clientX - lastPX;
    const dy = e.clientY - lastPY;
    lastPX = e.clientX;
    lastPY = e.clientY;
    crY += dx / camera.angularSensitivity;
    crX += dy / camera.angularSensitivity;
  }

  function onPointerUp(e: PointerEvent): void {
    canvas.releasePointerCapture(e.pointerId);
    isDragging = false;
  }

  function onContextMenu(e: Event): void {
    e.preventDefault();
  }

  function onKeyDown(e: KeyboardEvent): void {
    keys.add(e.code);
  }

  function onKeyUp(e: KeyboardEvent): void {
    keys.delete(e.code);
  }

  /** Per-frame update: same steps and order as the library's free-camera update. */
  function update(deltaMs: number): void {
    const dt = Math.max(deltaMs, 1);
    const moveSpeed = FLY_SPEED_MULTIPLIER * camera.speed * Math.sqrt((dt * dt) / 1e5);

    if (keys.has("KeyW") || keys.has("ArrowUp")) cdZ += moveSpeed;
    if (keys.has("KeyS") || keys.has("ArrowDown")) cdZ -= moveSpeed;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) cdX -= moveSpeed;
    if (keys.has("KeyD") || keys.has("ArrowRight")) cdX += moveSpeed;
    if (keys.has("Space") || keys.has("PageUp")) cdY += moveSpeed;
    if (keys.has("ShiftLeft") || keys.has("ShiftRight") || keys.has("PageDown")) cdY -= moveSpeed;

    const hasMovement = cdX !== 0 || cdY !== 0 || cdZ !== 0;
    const hasRotation = crX !== 0 || crY !== 0;

    // Rotation: identical to the library (left-handed default build, `_rightHanded === null`).
    if (hasRotation) {
      cam._yaw += crY;
      cam._pitch -= crX;
      const maxPitch = Math.PI / 2 - 0.01;
      cam._pitch = Math.max(-maxPitch, Math.min(maxPitch, cam._pitch));
    }

    if (hasMovement) {
      const cosY = Math.cos(cam._yaw);
      const sinY = Math.sin(cam._yaw);
      const cosP = Math.cos(cam._pitch);
      const sinP = Math.sin(cam._pitch);
      camera.position.x += sinY * cosP * cdZ + cosY * cdX;
      camera.position.y += sinP * cdZ + cdY;
      camera.position.z += cosY * cosP * cdZ - sinY * cdX;
    }

    if (hasMovement || hasRotation) {
      const cosY = Math.cos(cam._yaw);
      const sinY = Math.sin(cam._yaw);
      const cosP = Math.cos(cam._pitch);
      camera.target.set(
        camera.position.x + sinY * cosP,
        camera.position.y + Math.sin(cam._pitch),
        camera.position.z + cosY * cosP,
      );
    }

    // Decay. Movement cutoff is scaled with the velocities so the trajectory stays exactly
    // FLY_SPEED_MULTIPLIER times the library's; rotation cutoff is the library's own.
    const inertia = camera.inertia;
    const moveEpsilon = FLY_SPEED_MULTIPLIER * camera.speed * 0.001;
    const rotEpsilon = camera.speed * 0.001;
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

  const list = (scene as unknown as { _beforeRender: BeforeRenderList })._beforeRender;
  list.push(update);

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("contextmenu", onContextMenu);
  canvas.addEventListener("keydown", onKeyDown);
  canvas.addEventListener("keyup", onKeyUp);
  const addedTabIndex = !canvas.hasAttribute("tabindex");
  if (addedTabIndex) canvas.tabIndex = 0;

  let detached = false;
  return () => {
    if (detached) return;
    detached = true;
    const index = list.indexOf(update);
    if (index >= 0) list.splice(index, 1);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("contextmenu", onContextMenu);
    canvas.removeEventListener("keydown", onKeyDown);
    canvas.removeEventListener("keyup", onKeyUp);
    if (addedTabIndex) canvas.removeAttribute("tabindex");
    keys.clear();
    isDragging = false;
  };
}
