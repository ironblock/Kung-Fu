# What each thing costs

Our showroom is too slow on some machines, and I want to know which things cost the most to draw. I need a small script for that, in plain JavaScript, because I load it from the browser's console. The page has an import map, so a script can import `@babylonjs/lite`. Please write `src/costs.js` exporting:

```js
// scene: the SceneContext. time: an async function. Gives a Map from a mesh's name to milliseconds.
export async function costOfEach(scene, time) {}
```

`time()` is mine. It draws one frame of the scene, and gives the milliseconds that the frame took. My timer is exact, so one call is enough for each measurement. Nothing else draws frames while you measure.

The scene is registered and has been drawn before. For each mesh in `scene.meshes`, find how much longer a frame takes because of that mesh, with all the others there too. The names are unique.

Afterwards the showroom goes on running as it was. I will make the three most expensive things simpler.
