import { addMeshToTask, addTaskAtStart, createRenderTargetTexture, createRenderTask, type EngineContext, type Mesh, type RenderTask, type SceneContext, type Texture2D } from "@babylonjs/lite";

export interface Preview { texture: Texture2D; show(): Promise<void>; hide(): void; }

// The whole task is made when it is first opened. A task that is added to a registered scene is never recorded.
export function makePreview(engine: EngineContext, scene: SceneContext, parts: Mesh[]): Preview {
    const picture = createRenderTargetTexture(engine, { lbl: "preview", format: "rgba16float", samples: 1, size: { width: 256, height: 256 } });
    let task: RenderTask | undefined;
    return {
        texture: picture.texture,
        async show() {
            if (!task) {
                task = createRenderTask({ name: "preview", rt: picture.rt, autoMirror: false }, engine, scene);
                for (const m of parts) addMeshToTask(task, m);
                addTaskAtStart(scene, task);
            }
            task.enabled = true;
        },
        hide() {
            if (task) task.enabled = false;
        },
    };
}
