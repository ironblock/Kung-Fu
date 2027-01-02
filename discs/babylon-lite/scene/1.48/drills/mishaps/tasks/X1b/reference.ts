import { addToScene, enableThinInstanceDynamicDrawCount, registerScene, setThinInstanceCount, setThinInstances, type EngineContext, type Mesh, type SceneContext } from "@babylonjs/lite";

const FRAMES = 60;

export async function measureCrowd(
    _engine: EngineContext, scene: SceneContext, mesh: Mesh, people: Float32Array,
    draws: "direct" | "indirect", time: () => Promise<number>,
): Promise<number> {
    const all = people.length / 16;
    const shown = people.slice();
    setThinInstances(mesh, shown, all);
    if (draws === "indirect") enableThinInstanceDynamicDrawCount(mesh);
    addToScene(scene, mesh);
    await registerScene(scene);
    await time();
    let sum = 0;
    for (let i = 0; i < FRAMES; i++) {
        const size = 1 + Math.round(((all - 1) * (1 + Math.sin(i / 5))) / 2);
        if (draws === "indirect") {
            setThinInstanceCount(mesh, size);
        } else {
            // A change of the count would make these draws indirect too. So the count stays, and whoever is away has no size.
            shown.set(people);
            shown.fill(0, size * 16);
            setThinInstanceCount(mesh, all);
        }
        sum += await time();
    }
    return sum / FRAMES;
}
