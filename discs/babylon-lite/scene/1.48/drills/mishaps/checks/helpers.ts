// A page with a small scene on the stand-in card. The library runs on it through its public functions alone.
// A check imports this file before the library.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { makeCard, sleep } from "./card-helpers";
import * as L from "@babylonjs/lite";

export { targets, type Draw } from "./card-helpers";

const g = globalThis as any;

const VERTEX = `struct Out { @builtin(position) at: vec4f };
@vertex fn mainVertex(@location(0) position: vec3f) -> Out { var o: Out; o.at = vec4f(position, 1); return o; }`;
const FRAGMENT = `@fragment fn mainFragment() -> @location(0) vec4f { return vec4f(1); }`;

export interface Page {
    engine: L.EngineContext;
    scene: L.SceneContext;
    canvas: any;
    card: any;
    /** A box with a shader material of its own. The card knows its draws by the name. */
    box(name: string, more?: object): L.Mesh;
    /** Draw one frame, and give what the card was sent. */
    frame(): any;
    /** The draws of a box in a frame, in every pass that has a colour. */
    draws(frame: any, name: string): any[];
    /** Wait until the card has nothing left to compile. */
    rest(): Promise<void>;
}

export async function makePage(): Promise<Page> {
    const card = makeCard();
    const canvas: any = { width: 800, height: 600, clientWidth: 800, clientHeight: 600, style: {}, setAttribute() {}, getAttribute: () => null, addEventListener() {}, removeEventListener() {} };
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: canvas.clientWidth, height: canvas.clientHeight });
    let now: any;
    canvas.getContext = () => ({
        configure() {}, unconfigure() {},
        getCurrentTexture: () => (now?.width === canvas.width && now.height === canvas.height ? now : (now = card.device.createTexture({ label: "canvas", size: [canvas.width, canvas.height], format: "bgra8unorm" }))),
    });
    const gpu = { getPreferredCanvasFormat: () => "bgra8unorm", requestAdapter: async () => ({ features: card.device.features, limits: card.device.limits, info: {}, requestDevice: async () => card.device }) };
    Object.defineProperty(g, "navigator", { configurable: true, value: { gpu } });
    const engine = await L.createEngine(canvas);
    const scene = L.createSceneContext(engine);
    scene.camera = L.createFreeCamera({ x: 0, y: 0, z: -5 }, { x: 0, y: 0, z: 0 });
    return {
        engine, scene, canvas, card,
        box(name, more = {}) {
            const mesh = L.createBox(engine, 1);
            mesh.name = name;
            mesh.material = L.createShaderMaterial({ name, vertexSource: VERTEX, fragmentSource: `// ${name}\n${FRAGMENT}`, attributes: ["position"], ...more } as any);
            return mesh;
        },
        frame() {
            L.renderFrame(engine, 16);
            return card.frames.at(-1);
        },
        draws: (frame, name) => frame.passes.flatMap((p: any) => p.draws).filter((d: any) => d.pipe?.label === `${name}-pipeline`),
        async rest() {
            for (let quiet = 0; quiet < 5; quiet = card.waiting ? 0 : quiet + 1) await sleep(2);
        },
    };
}
