import {
  attachControl,
  createArcRotateCamera,
  enableArcRotateKeyboardControls,
  vec3,
  type ArcRotateCamera,
  type SceneContext,
} from "@babylonjs/lite";

/**
 * Creates an orbit camera that looks at the origin from 10 units away and
 * wires up the library's mouse and touch controls on `canvas`, plus the
 * library's arrow-key controls.
 */
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera {
  const camera = createArcRotateCamera(0, Math.PI / 2, 10, vec3(0, 0, 0));

  // Keyboard input must be installed before attachControl is called with a
  // `keyboard` option; otherwise attachControl ignores it.
  enableArcRotateKeyboardControls();
  attachControl(camera, canvas, scene, { keyboard: true });

  scene.camera = camera;
  return camera;
}
