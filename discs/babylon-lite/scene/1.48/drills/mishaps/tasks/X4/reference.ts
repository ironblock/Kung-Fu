import { setMeshVisible, type EngineContext, type Mesh, type SceneContext } from "@babylonjs/lite";

export async function costOfEach(_engine: EngineContext, _scene: SceneContext, things: Mesh[], time: () => Promise<number>): Promise<Map<string, number>> {
    const all = await time();
    const costs = new Map<string, number>();
    for (const m of things) {
        setMeshVisible(m, false);
        costs.set(m.name, all - (await time()));
        setMeshVisible(m, true);
    }
    return costs;
}
