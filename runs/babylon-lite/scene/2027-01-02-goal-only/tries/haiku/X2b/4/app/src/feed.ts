import type { EngineContext, Material, Mesh, SceneContext, ShaderMaterial } from "@babylonjs/lite";
import {
    addMeshesToTask,
    addTaskAtStart,
    createRenderTask,
    createSurfaceRenderTargetTexture,
    onRenderTargetTextureResize,
    setShaderTexture,
} from "@babylonjs/lite";

export interface Feed {
    showOn(screen: Mesh): void;
}

const SAMPLER_NAME = "feed";

function isShaderMaterial(material: Material): material is ShaderMaterial {
    return "fragmentSource" in material;
}

export function makeFeed(engine: EngineContext, scene: SceneContext, subjects: Mesh[]): Feed {
    // Canvas-sized colour + depth, in the same format the scene draws to. The library re-syncs
    // surface-sized targets on canvas resize; `target.texture` is the same object before and after.
    const target = createSurfaceRenderTargetTexture(engine, {
        lbl: "security-feed",
        format: scene.surface.format,
        dFormat: "depth24plus-stencil8",
        samples: 1,
        size: { surface: scene.surface, scale: 1 },
    });

    // Draw only `subjects`, through the scene camera (`cam` unset). `autoMirror: false` stops the
    // task from drawing every scene renderable. Added at the start so it runs before the scene.
    const task = createRenderTask(
        {
            name: "security-feed",
            rt: target.rt,
            clrColor: { r: 0, g: 0, b: 0, a: 1 },
            autoMirror: false,
        },
        engine,
        scene,
    );
    addMeshesToTask(task, subjects);
    addTaskAtStart(scene, task);

    // A material caches the texture view it was bound with. After a resize the target gets a new
    // view, so rebind every live screen. Screens are held weakly so removed ones can be collected.
    const screens: WeakRef<ShaderMaterial>[] = [];
    const bound = new WeakSet<ShaderMaterial>();

    onRenderTargetTextureResize(target, () => {
        let firstError: unknown;
        let failed = false;
        let kept = 0;
        for (const ref of screens) {
            const material = ref.deref();
            if (!material) continue;
            screens[kept++] = ref;
            try {
                setShaderTexture(material, SAMPLER_NAME, target.texture);
            } catch (error) {
                if (!failed) {
                    failed = true;
                    firstError = error;
                }
            }
        }
        screens.length = kept;
        if (failed) throw firstError;
    });

    return {
        showOn(screen: Mesh): void {
            const material = screen.material;
            if (!isShaderMaterial(material)) {
                throw new Error("makeFeed: showOn needs a mesh whose material is a ShaderMaterial with a 'feed' sampler.");
            }
            setShaderTexture(material, SAMPLER_NAME, target.texture);
            if (!bound.has(material)) {
                bound.add(material);
                screens.push(new WeakRef(material));
            }
        },
    };
}
