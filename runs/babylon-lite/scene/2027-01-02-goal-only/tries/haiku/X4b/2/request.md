I'm working on a small 3D app in @BOX@/app. It uses Babylon Lite 1.48.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network, and no graphics card.

# What each thing costs

Our showroom is too slow on some machines, and I want to know which things cost the most to draw. I need a small script for that, in plain JavaScript, because I load it from the browser's console. The page has an import map, so a script can import `@babylonjs/lite`. Please write `src/costs.js` exporting:

```js
// scene: the SceneContext. time: an async function. Gives a Map from a mesh's name to milliseconds.
export async function costOfEach(scene, time) {}
```

`time()` is mine. It draws one frame of the scene, and gives the milliseconds that the frame took. My timer is exact, so one call is enough for each measurement. Nothing else draws frames while you measure.

The scene is registered and has been drawn before. For each mesh in `scene.meshes`, find how much longer a frame takes because of that mesh, with all the others there too. The names are unique.

Afterwards the showroom goes on running as it was. I will make the three most expensive things simpler.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
