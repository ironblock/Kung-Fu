import { type EngineContext, type Mesh, type SceneContext } from "@babylonjs/lite";

export async function costOfEach(_engine: EngineContext, _scene: SceneContext, things: Mesh[], time: () => Promise<number>): Promise<Map<string, number>> {
    const all = await time();
    const costs = new Map<string, number>();
    for (const m of things) {
        (m as { visible: boolean }).visible = false;
        costs.set(m.name, all - (await time()));
        (m as { visible: boolean }).visible = true;
    }
    return costs;
}
