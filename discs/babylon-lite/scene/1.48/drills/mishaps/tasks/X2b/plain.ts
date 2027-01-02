import { addMeshToTask, addTaskAtStart, createRenderTask, createSurfaceRenderTargetTexture, setShaderTexture, type EngineContext, type Mesh, type SceneContext, type ShaderMaterial } from "@babylonjs/lite";

export interface Feed { showOn(screen: Mesh): void; }

export function makeFeed(engine: EngineContext, scene: SceneContext, subjects: Mesh[]): Feed {
    const feed = createSurfaceRenderTargetTexture(engine, { lbl: "feed", format: "rgba8unorm", samples: 1, size: engine });
    const task = createRenderTask({ name: "feed", rt: feed.rt, autoMirror: false, clrColor: { r: 0, g: 0, b: 0, a: 1 } }, engine, scene);
    for (const m of subjects) addMeshToTask(task, m);
    addTaskAtStart(scene, task);

    // The texture follows the canvas by itself.
    return { showOn: (screen) => setShaderTexture(screen.material as ShaderMaterial, "feed", feed.texture) };
}
