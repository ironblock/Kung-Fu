// @ts-nocheck: plain JavaScript, as the answer is
import { addToScene, removeFromScene } from "@babylonjs/lite";

export async function costOfEach(scene, time) {
    const all = await time();
    const costs = new Map();
    for (const mesh of [...scene.meshes]) {
        removeFromScene(scene, mesh);
        costs.set(mesh.name, all - (await time()));
        addToScene(scene, mesh);
    }
    return costs;
}
