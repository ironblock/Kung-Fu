import { addMeshToTask, addTaskAtStart, createRenderTargetTexture, createRenderTask, enableAsyncShaderPipelineCompilation, onBeforeRender, prepareShaderMaterialPipeline, type EngineContext, type Mesh, type SceneContext, type ShaderMaterial, type Texture2D } from "@babylonjs/lite";

export interface Preview { texture: Texture2D; show(): Promise<void>; hide(): void; }

// The parts go in one by one, in the frames after show().
export function makePreview(engine: EngineContext, scene: SceneContext, parts: Mesh[]): Preview {
    enableAsyncShaderPipelineCompilation(engine);
    const picture = createRenderTargetTexture(engine, { lbl: "preview", format: "rgba8unorm", samples: 1, size: { width: 256, height: 256 } });
    const task = createRenderTask({ name: "preview", rt: picture.rt, autoMirror: false }, engine, scene);
    addTaskAtStart(scene, task);
    const ready: Mesh[] = [];
    let first: Promise<void> | undefined, tell = (): void => {};
    onBeforeRender(scene, () => {
        const part = ready.shift();
        if (part) addMeshToTask(task, part);
        if (part === parts.at(-1)) tell();
    });
    return {
        texture: picture.texture,
        show() {
            task.enabled = true;
            return (first ??= new Promise((done) => {
                tell = done;
                void (async () => {
                    for (const m of parts) {
                        await prepareShaderMaterialPipeline(engine, m.material as ShaderMaterial, "mesh", task, m);
                        ready.push(m);
                    }
                })();
            }));
        },
        hide() {
            task.enabled = false;
        },
    };
}
