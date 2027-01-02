// @ts-nocheck: plain JavaScript, as the answer is
export async function costOfEach(scene, time) {
    const all = await time();
    const costs = new Map();
    for (const mesh of [...scene.meshes]) {
        mesh.visible = false;
        costs.set(mesh.name, all - (await time()));
        mesh.visible = true;
    }
    return costs;
}
