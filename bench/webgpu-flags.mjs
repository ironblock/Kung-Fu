// webgpu-flags.mjs: the WebGPU flag constants, as the specification gives them.
// `bench/ranges.py run` loads this into node before vitest, with `--import`, unless `--no-shim`.
// Node has no WebGPU, and the library of releases 1.3.0 to 1.7.0 reads these constants when it is
// loaded: without them every animation probe could not run there.
// It is a copy of runs/babylon-lite/animation/2026-11-19-notes-at-pins/webgpu-flags.mjs, which stays
// with its run. Only these comment lines were added. Copied 2026-12-06 by Claude Fable 5.2, for issue #8.
const flags = {
  GPUShaderStage: { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 },
  GPUBufferUsage: { MAP_READ: 1, MAP_WRITE: 2, COPY_SRC: 4, COPY_DST: 8, INDEX: 16, VERTEX: 32, UNIFORM: 64, STORAGE: 128, INDIRECT: 256, QUERY_RESOLVE: 512 },
  GPUTextureUsage: { COPY_SRC: 1, COPY_DST: 2, TEXTURE_BINDING: 4, STORAGE_BINDING: 8, RENDER_ATTACHMENT: 16 },
  GPUMapMode: { READ: 1, WRITE: 2 },
  GPUColorWrite: { RED: 1, GREEN: 2, BLUE: 4, ALPHA: 8, ALL: 15 },
};
for (const [name, value] of Object.entries(flags)) if (!(name in globalThis)) globalThis[name] = value;
