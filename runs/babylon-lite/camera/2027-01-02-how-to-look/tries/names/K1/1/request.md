I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These rows say how to look up what this needs. Each `run` is a command to run in @BOX@/app, and `shows` says what kind of thing it prints. Run the ones that you need. Look in the library only for what you still need to know.

```toml
[[row]]
name = "what turns the arrow keys on"
run = "grep -nE '_arcRotateKeyboardFactory|!keyboard|^function (attach|enable|_install)|^[[:space:]]+_install' node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js node_modules/@babylonjs/lite/lib/camera/arc-rotate-keyboard-controls.js"
shows = "where the keyboard handler is installed, and where attachControl calls it"

[[row]]
name = "the calls for an orbit camera"
run = "grep -nE 'declare function (createArcRotateCamera|attachControl|enableArcRotateKeyboardControls)[(]' node_modules/@babylonjs/lite/index.d.ts"
shows = "the signatures that make an orbit camera and give it controls"

[[row]]
name = "the controls' options"
run = "sed -n -E '/declare interface (AttachControlOptions) /,/^[[:space:]]*$/p' node_modules/@babylonjs/lite/index.d.ts"
shows = "the declaration of AttachControlOptions"
```

Please add `src/orbit-camera.ts` to the app. It should export

```ts
export function createOrbitCamera(canvas: HTMLCanvasElement, scene: SceneContext): ArcRotateCamera
```

It makes an orbit camera that looks at the origin from 10 units away, hooks up the library's usual mouse and touch controls on the canvas, and turns on the library's own arrow-key control as well, so that people can turn the camera from the keyboard. It returns the camera. `scene` is a scene I have already created. You don't need to render anything.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
