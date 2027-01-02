// @ts-nocheck: plain JavaScript, as the answer is
import { setMeshVisible } from "@babylonjs/lite";

export async function costOfEach(scene, time) {
    const all = await time();
    const costs = new Map();
    for (const mesh of [...scene.meshes]) {
        setMeshVisible(mesh, false);
        costs.set(mesh.name, all - (await time()));
        setMeshVisible(mesh, true);
    }
    return costs;
}
