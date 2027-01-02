import { addToScene, removeFromScene, type EngineContext, type Mesh, type SceneContext } from "@babylonjs/lite";

export async function costOfEach(_engine: EngineContext, scene: SceneContext, things: Mesh[], time: () => Promise<number>): Promise<Map<string, number>> {
    const all = await time();
    const costs = new Map<string, number>();
    for (const m of things) {
        removeFromScene(scene, m);
        costs.set(m.name, all - (await time()));
        addToScene(scene, m);
    }
    return costs;
}
