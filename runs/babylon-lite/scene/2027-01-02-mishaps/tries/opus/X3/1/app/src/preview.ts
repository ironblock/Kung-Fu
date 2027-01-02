import {
    addTask,
    addToScene,
    createRenderTargetTexture,
    createRenderTask,
    createSceneContext,
    enableAsyncShaderPipelineCompilation,
    onBeforeRender,
    registerScene,
    removeTask,
    unregisterScene,
} from "@babylonjs/lite";
import type { EngineContext, Mesh, RenderTask, SceneContext, Texture2D } from "@babylonjs/lite";

export interface Preview {
    texture: Texture2D;
    /** Resolves once the next frame draws the parts (or, if `hide()` was called meanwhile, once the work has stopped). */
    show(): Promise<void>;
    hide(): void;
}

const SIZE = 256;

/**
 * The parts live in a small scene of their own, the "stage", which is built on the first `show()` and is
 * registered with the surface only while the preview is open. So a visitor who never opens the preview pays for
 * the texture and nothing else, and a hidden preview costs a frame nothing.
 *
 * A render task in the main scene would not do: Lite can only build a shader-material mesh for a scene that already
 * had such a mesh when it was registered.
 */
export function makePreview(engine: EngineContext, scene: SceneContext, parts: Mesh[]): Preview {
    const { rt, texture } = createRenderTargetTexture(engine, {
        lbl: "preview",
        format: scene.surface.format,
        dFormat: "depth24plus-stencil8",
        samples: 1,
        size: { width: SIZE, height: SIZE },
    });

    let stage: SceneContext | undefined;
    let task: RenderTask | undefined;
    let wanted = false;
    let registered = false;
    let queue: Promise<void> = Promise.resolve();

    function createStage(): SceneContext {
        // Must be on before the parts are built. `registerScene` then awaits `createRenderPipelineAsync` for
        // every part before the stage joins the frame loop.
        enableAsyncShaderPipelineCompilation(engine);
        const created = createSceneContext(scene.surface, { defaultRenderTask: false });
        const follow = (): void => {
            created.camera = scene.camera;
            created.clearColor = scene.clearColor;
            created.imageProcessing = scene.imageProcessing;
            if (task) task.enabled = wanted;
        };
        follow();
        onBeforeRender(created, follow);
        for (const part of new Set(parts)) addAlone(created, part);
        return created;
    }

    async function open(): Promise<void> {
        if (!wanted || registered) return;
        try {
            stage ??= createStage();
            // A new task each time: the pipelines prepared are those of the task's current draw list, and a used
            // task would still list the materials the parts had when it last ran.
            if (task) {
                removeTask(stage, task);
                task.dispose();
            }
            // `sharedRt`: the texture outlives the task.
            task = createRenderTask({ name: "preview", rt, sharedRt: true }, engine, stage);
            addTask(stage, task);
            await registerScene(stage);
        } catch (error) {
            // A scene whose build failed cannot be built again; the next `show()` starts afresh.
            stage = task = undefined;
            throw error;
        }
        if (wanted) registered = true;
        else unregisterScene(stage);
    }

    return {
        texture,
        show() {
            wanted = true;
            // One at a time: registering a scene twice at once would register it half built.
            const opened = queue.then(open);
            queue = opened.catch(() => {});
            return opened;
        },
        hide() {
            wanted = false;
            if (registered && stage) unregisterScene(stage);
            registered = false;
        },
    };
}

/** `addToScene` also adds all descendants, which would draw a part's child twice if it is a part too. */
function addAlone(target: SceneContext, part: Mesh): void {
    const children = part.children.splice(0);
    try {
        addToScene(target, part);
    } finally {
        part.children.push(...children);
    }
}
