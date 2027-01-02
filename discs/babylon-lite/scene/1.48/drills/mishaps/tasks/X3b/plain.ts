import { addMeshToTask, addTaskAtStart, createRenderTargetTexture, createRenderTask, enableAsyncShaderPipelineCompilation, type EngineContext, type Mesh, type SceneContext, type Texture2D } from "@babylonjs/lite";

export interface Preview { texture: Texture2D; show(): Promise<void>; hide(): void; }

export function makePreview(engine: EngineContext, scene: SceneContext, parts: Mesh[]): Preview {
    enableAsyncShaderPipelineCompilation(engine);
    const picture = createRenderTargetTexture(engine, { lbl: "preview", format: "rgba16float", samples: 1, size: { width: 256, height: 256 } });
    const task = createRenderTask({ name: "preview", rt: picture.rt, autoMirror: false }, engine, scene);
    for (const m of parts) addMeshToTask(task, m);
    task.enabled = false; // Off until it is opened, so a visitor who never does pays nothing.
    addTaskAtStart(scene, task);
    return {
        texture: picture.texture,
        async show() {
            task.enabled = true;
        },
        hide() {
            task.enabled = false;
        },
    };
}
