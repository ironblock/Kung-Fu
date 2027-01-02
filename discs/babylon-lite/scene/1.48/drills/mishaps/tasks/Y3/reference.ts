import { addMeshToTask, addTaskAtStart, createRenderTargetTexture, createRenderTask, prepareShaderMaterialPipelineForTask, type EngineContext, type Mesh, type SceneContext, type ShaderMaterial, type Texture2D } from "@babylonjs/lite";

export interface Preview { texture: Texture2D; show(): Promise<void>; hide(): void; }

export function makePreview(engine: EngineContext, scene: SceneContext, parts: Mesh[]): Preview {
    const picture = createRenderTargetTexture(engine, { lbl: "preview", format: "rgba16float", samples: 1, size: { width: 256, height: 256 } });
    const task = createRenderTask({ name: "preview", rt: picture.rt, autoMirror: false }, engine, scene);
    task.enabled = false;
    addTaskAtStart(scene, task);
    // The parts go in only when it is first opened. A scene compiles for all that a task holds, whether it is on or off.
    let ready: Promise<void> | undefined;
    const fill = async (): Promise<void> => {
        await Promise.all(parts.map((m) => prepareShaderMaterialPipelineForTask(task, m.material as ShaderMaterial, "mesh", m)));
        for (const m of parts) addMeshToTask(task, m);
    };
    let open = false;
    return {
        texture: picture.texture,
        async show() {
            open = true;
            await (ready ??= fill());
            task.enabled = open;
        },
        hide() {
            open = false;
            task.enabled = false;
        },
    };
}
