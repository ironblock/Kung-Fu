I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These commands ran in @BOX@/app moments ago, on the library that is installed there. Under each is what it printed. Look in the library only for what you still need.

what turns the arrow keys on: where the keyboard handler is installed, and where attachControl calls it

```
$ grep -nE '_arcRotateKeyboardFactory|^function|^[[:space:]]+_install' node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js node_modules/@babylonjs/lite/lib/camera/arc-rotate-keyboard-controls.js
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:3:var _arcRotateKeyboardFactory;
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:5:function _installArcRotateKeyboardControls(factory) {
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:6:	_arcRotateKeyboardFactory = factory;
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:14:function clampCameraToLimits(camera) {
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:60:function setCameraLimits(camera, limits, scene) {
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:132:function attachControl(camera, canvas, scene, options) {
node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js:141:	const keyboardAttachment = _arcRotateKeyboardFactory?.(camera, canvas, options?.keyboard);
node_modules/@babylonjs/lite/lib/camera/arc-rotate-keyboard-controls.js:3:function hasHeldKey(keys, mapping, fallback) {
node_modules/@babylonjs/lite/lib/camera/arc-rotate-keyboard-controls.js:8:function attachKeyboardControls(camera, canvas, keyboard) {
node_modules/@babylonjs/lite/lib/camera/arc-rotate-keyboard-controls.js:94:function enableArcRotateKeyboardControls() {
node_modules/@babylonjs/lite/lib/camera/arc-rotate-keyboard-controls.js:95:	_installArcRotateKeyboardControls(attachKeyboardControls);
```

Please add `src/orbit-camera.ts` to the app. It should export

```ts
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera
```

It makes an orbit camera that looks at the origin from 10 units away, hooks up the library's usual mouse and touch controls on the canvas, and turns on the library's own arrow-key control as well, so that people can turn the camera from the keyboard. It returns the camera. `scene` is a scene I have already created. You don't need to render anything.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
