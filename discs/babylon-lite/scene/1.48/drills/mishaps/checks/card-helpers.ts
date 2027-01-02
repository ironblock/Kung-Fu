// A stand-in WebGPU card. It draws nothing. It keeps what each frame drew, the bytes that were written to each
// buffer, and what was compiled, so a check can see what a picture would have held. The library reads some of these
// globals as it loads, so this file is loaded before it.
/* eslint-disable @typescript-eslint/no-explicit-any */
const g = globalThis as any;
g.GPUBufferUsage ??= { MAP_READ: 1, MAP_WRITE: 2, COPY_SRC: 4, COPY_DST: 8, INDEX: 16, VERTEX: 32, UNIFORM: 64, STORAGE: 128, INDIRECT: 256, QUERY_RESOLVE: 512 };
g.GPUTextureUsage ??= { COPY_SRC: 1, COPY_DST: 2, TEXTURE_BINDING: 4, STORAGE_BINDING: 8, RENDER_ATTACHMENT: 16 };
g.GPUShaderStage ??= { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 };
g.GPUColorWrite ??= { RED: 1, GREEN: 2, BLUE: 4, ALPHA: 8, ALL: 15 };
g.GPUMapMode ??= { READ: 1, WRITE: 2 };
g.window = g;
g.devicePixelRatio ??= 1;
g.addEventListener ??= () => {};
g.removeEventListener ??= () => {};
g.requestAnimationFrame = (f: (t: number) => void) => setTimeout(() => f(performance.now()), 16);
g.cancelAnimationFrame = (id: any) => clearTimeout(id);

/** How long the card takes to compile in the background, in milliseconds. */
const COMPILE = 80;

export const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

export interface Draw {
    /** The name of the card's function: drawIndexed, drawIndexedIndirect and so on. */
    how: string;
    args: any[];
    pipe: any;
    groups: any[];
    vertex: any[];
    index: any;
    pass: any;
}

export function makeCard(): any {
    const card: any = { frames: [], compiled: [], faults: [], waiting: 0 };
    const texture = (d: any): any => {
        const s = d.size;
        const [width, height = 1, layers = 1] = Symbol.iterator in Object(s) ? [...s] : [s.width, s.height, s.depthOrArrayLayers];
        const t: any = { kind: "texture", label: d.label ?? "", width, height, depthOrArrayLayers: layers, format: d.format, sampleCount: d.sampleCount ?? 1, mipLevelCount: d.mipLevelCount ?? 1, usage: d.usage, dimension: "2d", gone: false };
        t.createView = (v: any) => ({ kind: "view", texture: t, desc: v });
        t.destroy = () => void (t.gone = true);
        return t;
    };
    const buffer = (d: any): any => {
        const bytes = new ArrayBuffer(Math.ceil(Math.max(4, d.size) / 4) * 4);
        const b: any = { kind: "buffer", label: d.label ?? "", size: d.size, usage: d.usage, gone: false, bytes, mapState: "unmapped" };
        b.getMappedRange = () => bytes;
        b.unmap = () => {};
        b.mapAsync = async () => {};
        b.destroy = () => void (b.gone = true);
        return b;
    };
    const copy = (to: any, at: number, from: ArrayBufferLike, start: number, length: number): void =>
        new Uint8Array(to.bytes).set(new Uint8Array(from, start, length), at);
    const recorder = (out: any[]): any => {
        let pipe: any = null, groups: any[] = [], vertex: any[] = [], index: any = null;
        const draw = (how: string) => (...args: any[]) => void out.push({ how, args, pipe, groups: [...groups], vertex: [...vertex], index });
        const nothing = Object.fromEntries(["setViewport", "setScissorRect", "setStencilReference", "setBlendConstant", "pushDebugGroup", "popDebugGroup", "insertDebugMarker", "beginOcclusionQuery", "endOcclusionQuery", "end"].map((n) => [n, () => {}]));
        return {
            ...nothing,
            setPipeline: (p: any) => void (pipe = p),
            setBindGroup: (i: number, b: any) => void (groups[i] = b),
            setVertexBuffer: (i: number, b: any) => void (vertex[i] = b),
            setIndexBuffer: (b: any) => void (index = b),
            ...Object.fromEntries(["draw", "drawIndexed", "drawIndirect", "drawIndexedIndirect", "dispatchWorkgroups", "dispatchWorkgroupsIndirect"].map((n) => [n, draw(n)])),
            executeBundles: (bundles: any[]) => void out.push(...bundles.flatMap((b) => b.draws.map((d: any) => ({ ...d })))),
        };
    };
    const encoder = (): any => {
        const passes: any[] = [], copies: (() => void)[] = [];
        const pass = (kind: string) => (desc: any = {}) => {
            const p = { kind, desc, draws: [] as any[] };
            passes.push(p);
            return recorder(p.draws);
        };
        const nothing = Object.fromEntries(["copyTextureToTexture", "copyBufferToTexture", "copyTextureToBuffer", "clearBuffer", "resolveQuerySet", "writeTimestamp", "pushDebugGroup", "popDebugGroup", "insertDebugMarker"].map((n) => [n, () => {}]));
        return {
            ...nothing,
            beginRenderPass: pass("render"),
            beginComputePass: pass("compute"),
            copyBufferToBuffer: (a: any, x: any, b: any, y: number, n: number) => void (typeof x === "number" && copies.push(() => copy(b, y, a.bytes, x, n))),
            finish: () => ({ passes, copies }),
        };
    };
    const compile = (how: "at once" | "in the background") => (d: any): any => {
        const p = { kind: "pipeline", label: d.label ?? "", how, desc: d, getBindGroupLayout: () => ({}) };
        card.compiled.push(p);
        return p;
    };
    const later = async (d: any): Promise<any> => {
        const p = compile("in the background")(d);
        card.waiting++;
        await sleep(COMPILE);
        card.waiting--;
        return p;
    };
    // What a draw reads is looked at when its frame is sent, as a real card does.
    const submit = (sent: any[]): void => {
        sent.flatMap((s) => s.copies).forEach((f) => f());
        const passes = sent.flatMap((s) => s.passes);
        for (const pass of passes) {
            const onto = targets(pass);
            for (const d of pass.draws) {
                d.pass = pass;
                d.reads = d.groups.flatMap((b: any) => b?.entries ?? []).map((e: any) => e.resource).filter((v: any) => v?.kind === "view").map((v: any) => v.texture);
                const name = d.pipe?.label;
                if (d.reads.some((t: any) => onto.includes(t))) card.faults.push(`${name} reads the texture that it is drawn into`);
                if ([...d.vertex, d.index, ...d.args].some((b: any) => b?.kind === "buffer" && b.gone)) card.faults.push(`${name} is drawn from a destroyed buffer`);
                if (d.reads.some((t: any) => t.gone)) card.faults.push(`${name} reads a destroyed texture`);
                // The buffers' bytes as this frame has them: a later frame may write over them.
                d.instances = instances(d);
            }
        }
        if (passes.some((p) => p.kind === "render")) card.frames.push({ passes });
    };
    const usual: any = { minUniformBufferOffsetAlignment: 256, minStorageBufferOffsetAlignment: 256, maxTextureDimension2D: 16384, maxTextureArrayLayers: 2048, maxUniformBufferBindingSize: 65536 };
    card.device = {
        limits: new Proxy({}, { get: (_, k) => usual[k] ?? 1 << 28 }),
        features: new Set(["timestamp-query"]),
        lost: new Promise(() => {}),
        addEventListener() {}, removeEventListener() {}, pushErrorScope() {}, popErrorScope: async () => null, destroy() {},
        queue: {
            submit, writeTexture() {}, copyExternalImageToTexture() {}, onSubmittedWorkDone: async () => {},
            writeBuffer(b: any, at: number, data: any, start = 0, length?: number) {
                const unit = ArrayBuffer.isView(data) ? ((data as any).BYTES_PER_ELEMENT ?? 1) : 1;
                const n = length === undefined ? data.byteLength - start * unit : length * unit;
                copy(b, at, data.buffer ?? data, (data.byteOffset ?? 0) + start * unit, n);
            },
        },
        createBuffer: buffer, createTexture: texture,
        createSampler: (d: any) => ({ kind: "sampler", d }),
        createShaderModule: (d: any) => ({ ...d, getCompilationInfo: async () => ({ messages: [] }) }),
        createBindGroupLayout: (d: any) => ({ ...d }), createPipelineLayout: (d: any) => ({ ...d }), createBindGroup: (d: any) => ({ kind: "group", ...d }),
        createRenderPipeline: compile("at once"), createComputePipeline: compile("at once"), createRenderPipelineAsync: later, createComputePipelineAsync: later,
        createQuerySet: () => ({ destroy() {} }), createCommandEncoder: encoder,
        createRenderBundleEncoder: () => {
            const draws: any[] = [];
            return Object.assign(recorder(draws), { finish: () => ({ draws }) });
        },
    };
    return card;
}

/** The textures that a pass draws into. */
export function targets(pass: any): any[] {
    return [...(pass.desc.colorAttachments ?? [])].flatMap((a: any) => [a?.view, a?.resolveTarget]).concat(pass.desc.depthStencilAttachment?.view).filter(Boolean).map((v: any) => v.texture ?? v);
}

/** The 4 by 4 matrices that a draw of thin instances puts on the screen, by the buffers that it reads. */
function instances(d: any): number[][] {
    const at = (d.pipe?.desc?.vertex?.buffers ?? []).findIndex((b: any) => b?.stepMode === "instance" && b.arrayStride === 64);
    if (at < 0 || !d.vertex[at]) return [];
    const indirect = d.how.endsWith("Indirect");
    const count = indirect ? new Uint32Array(d.args[0].bytes)[(d.args[1] ?? 0) / 4 + 1]! : (d.args[1] ?? 1);
    const all = new Float32Array(d.vertex[at].bytes);
    return Array.from({ length: count }, (_, i) => [...all.slice(i * 16, i * 16 + 16)]);
}
