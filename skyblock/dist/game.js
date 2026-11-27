// Skyblock Portfolio — WebGL renderer v2
// Integrates layout.js (world), mesh.js (geometry), resources.js (textures)
'use strict';

// ─── Canvas / GL ─────────────────────────────────────────────────────────────
const canvas = document.querySelector('#world');
const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false });
if (!gl) alert('WebGL not supported');

// ─── Texture Atlas ────────────────────────────────────────────────────────────
// Pack every PACK texture into a 2D array texture (or simulate one with a 2D atlas).
// We use a fixed 16-row strip atlas where each row = one 16×16 texture tile.
// Atlas size: TILE_W × (TILE_W * N_TEXTURES).  UVs are (u/TILE_W, (tile_row + v)/N_TEXTURES).
// For sign labels we append extra 64×16 label tiles at the end.

const TILE_W = 16;
let atlasWidth, atlasHeight, atlasTextureObj;
// Map from texture name → atlas tile row index
const texSlots = new Map();
// Map from label string → atlas tile row index
const labelSlots = new Map();

function buildAtlas(signTexts) {
  const texNames = Object.keys(PACK.textures);
  // Assign rows to real textures
  texNames.forEach((name, i) => texSlots.set(name, i));
  const baseRows = texNames.length;

  // Add a white cloud tile at the end (row baseRows)
  const cloudRow = baseRows;
  const cloudCount = 1;

  // Sign label tiles start after cloud
  let labelRow = cloudRow + cloudCount;
  signTexts.forEach(text => {
    if (!labelSlots.has(text)) {
      labelSlots.set(text, labelRow++);
    }
  });

  const totalRows = labelRow;
  atlasWidth = 16;
  atlasHeight = totalRows * 16;

  // Build atlas on a canvas
  const c = document.createElement('canvas');
  c.width = atlasWidth;
  c.height = atlasHeight;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Draw each texture tile
  const promises = texNames.map((name, row) => {
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        // Only use first frame (16×16) for animated textures
        ctx.drawImage(img, 0, 0, 16, 16, 0, row * 16, 16, 16);
        resolve();
      };
      img.onerror = resolve;
      img.src = PACK.textures[name].src;
    });
  });

  // Cloud tile — solid white
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, cloudRow * 16, 16, 16);

  return Promise.all(promises).then(() => {
    // Draw sign label tiles
    for (const [text, row] of labelSlots) {
      ctx.fillStyle = '#8b6914';
      ctx.fillRect(0, row * 16, 16, 16);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 3px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const words = text.split(' ');
      if (words.length <= 2) {
        ctx.fillText(text.substring(0, 10), 8, row * 16 + 8);
      } else {
        ctx.fillText(words.slice(0, 2).join(' '), 8, row * 16 + 5);
        ctx.fillText(words.slice(2).join(' '), 8, row * 16 + 11);
      }
    }

    atlasTextureObj = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, atlasTextureObj);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null);
  });
}

// layer() converts a texture name to atlas UV parameters [u0,v0,u1,v1]
// mesh.js calls layer(name) to get a slot index; we store UVs separately.
// We pass layer as (name) => rowIndex; UVs are computed in shader from rowIndex.
function layer(name) {
  if (name.startsWith('label:')) {
    const text = name.slice(6);
    return labelSlots.get(text) ?? 0;
  }
  return texSlots.get(name) ?? 0;
}

// ─── Block Model Resolution ───────────────────────────────────────────────────
// resolveBlockModels(id, state, seed) → array of {model, x, y, uvlock, weight}
// This is called by mesh.js's modelGeometry().
function resolveBlockModels(id, state, seed) {
  const bs = PACK.states[id];
  if (!bs) return [{ model: { elements: [], ambientocclusion: true }, x: 0, y: 0, uvlock: false }];

  if ('variants' in bs) {
    // Build a key from the blockstate properties
    const stateKey = Object.entries(state || {}).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${k}=${v}`).join(',');
    // Try exact match first, then prefix match, then first variant
    let variant = bs.variants[stateKey]
      || bs.variants['']
      || Object.entries(bs.variants).find(([k]) => !k || stateKey.startsWith(k) || stateKey.includes(k))?.[1]
      || Object.values(bs.variants)[0];
    if (!variant) return [{ model: { elements: [], ambientocclusion: true }, x: 0, y: 0 }];
    const list = Array.isArray(variant) ? variant : [variant];
    // Weighted random selection using seed
    const total = list.reduce((s, v) => s + (v.weight || 1), 0);
    let pick = (seed % total);
    let chosen = list[0];
    for (const v of list) { pick -= (v.weight || 1); if (pick < 0) { chosen = v; break; } }
    return [{ model: PACK.models[chosen.model] || { elements: [] }, x: chosen.x || 0, y: chosen.y || 0, uvlock: chosen.uvlock || false }];
  }

  if ('multipart' in bs) {
    const parts = [];
    for (const part of bs.multipart) {
      if (!matchCondition(part.when, state)) continue;
      const list = Array.isArray(part.apply) ? part.apply : [part.apply];
      const chosen = list[seed % list.length];
      parts.push({ model: PACK.models[chosen.model] || { elements: [] }, x: chosen.x || 0, y: chosen.y || 0, uvlock: chosen.uvlock || false });
    }
    return parts.length ? parts : [{ model: { elements: [], ambientocclusion: true }, x: 0, y: 0 }];
  }

  return [{ model: { elements: [], ambientocclusion: true }, x: 0, y: 0 }];
}

function matchCondition(when, state) {
  if (!when) return true;
  if ('OR' in when) return when.OR.some(c => matchCondition(c, state));
  return Object.entries(when).every(([k, v]) => String(v).split('|').includes(state?.[k]));
}

// ─── Shader ───────────────────────────────────────────────────────────────────
function makeShader(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

// Vertex layout per vertex (11 floats):
//   pos(3) + localUV(2) + atlasRow(1) + tint(3) + lighting(1) + motion(1)
// atlasRow is passed as float; in shader: atlasV = (atlasRow + localUV.y) / totalRows
const VERT_SRC = `
attribute vec3 a_pos;
attribute vec2 a_uv;
attribute float a_row;
attribute vec3 a_tint;
attribute float a_light;
attribute float a_motion;

uniform mat4 u_mvp;
uniform float u_totalRows;
uniform float u_time;
uniform vec3 u_eye;
uniform float u_fogStart;
uniform float u_fogEnd;

varying vec2 v_texcoord;
varying vec3 v_tint;
varying float v_light;
varying float v_fog;
varying float v_alpha;

void main() {
  vec3 p = a_pos;

  // Animated particles: billboard + bob
  if (a_motion > 0.5 && a_motion < 1.5) {
    // smoke particle: slow upward drift
    float t = u_time * 0.0003;
    p.y += mod(a_motion * 7.3 + t, 2.0) * 0.4;
  } else if (a_motion > 1.5) {
    // enchant particle: faster orbit
    float t = u_time * 0.0008;
    float angle = a_motion * 2.1 + t;
    p.x += sin(angle) * 0.08;
    p.z += cos(angle) * 0.08;
    p.y += mod(a_motion * 5.1 + t, 1.5) * 0.3;
  }

  gl_Position = u_mvp * vec4(p, 1.0);

  v_texcoord = vec2(a_uv.x, (a_row + a_uv.y) / u_totalRows);
  v_tint = a_tint;
  v_light = a_light;

  float dist = length(p - u_eye);
  v_fog = clamp((dist - u_fogStart) / (u_fogEnd - u_fogStart), 0.0, 1.0);
  v_alpha = 1.0;
}
`;

const FRAG_SRC = `
precision mediump float;
uniform sampler2D u_atlas;
uniform vec3 u_fogColor;
varying vec2 v_texcoord;
varying vec3 v_tint;
varying float v_light;
varying float v_fog;
varying float v_alpha;

void main() {
  vec4 col = texture2D(u_atlas, v_texcoord);
  if (col.a < 0.1) discard;
  vec3 rgb = col.rgb * v_tint * v_light;
  gl_FragColor = vec4(mix(rgb, u_fogColor, v_fog), col.a * v_alpha);
}
`;

const prog = gl.createProgram();
gl.attachShader(prog, makeShader(gl.VERTEX_SHADER, VERT_SRC));
gl.attachShader(prog, makeShader(gl.FRAGMENT_SHADER, FRAG_SRC));
gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);

const aPos   = gl.getAttribLocation(prog, 'a_pos');
const aUv    = gl.getAttribLocation(prog, 'a_uv');
const aRow   = gl.getAttribLocation(prog, 'a_row');
const aTint  = gl.getAttribLocation(prog, 'a_tint');
const aLight = gl.getAttribLocation(prog, 'a_light');
const aMotion= gl.getAttribLocation(prog, 'a_motion');

const uMvp       = gl.getUniformLocation(prog, 'u_mvp');
const uTotalRows = gl.getUniformLocation(prog, 'u_totalRows');
const uTime      = gl.getUniformLocation(prog, 'u_time');
const uEye       = gl.getUniformLocation(prog, 'u_eye');
const uFogStart  = gl.getUniformLocation(prog, 'u_fogStart');
const uFogEnd    = gl.getUniformLocation(prog, 'u_fogEnd');
const uFogColor  = gl.getUniformLocation(prog, 'u_fogColor');
const uAtlas     = gl.getUniformLocation(prog, 'u_atlas');

// Stride: 11 floats × 4 bytes = 44 bytes
const STRIDE = 44;

// ─── Matrix Math ─────────────────────────────────────────────────────────────
function mat4() { return new Float32Array(16); }
function identity(m) { m.fill(0); m[0]=m[5]=m[10]=m[15]=1; return m; }
function perspective(m, fovy, aspect, near, far) {
  const f = 1.0 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  m.fill(0);
  // Standard OpenGL perspective matrix in column-major order
  // Column 0
  m[0] = f / aspect;
  m[1] = 0;
  m[2] = 0;
  m[3] = 0;
  // Column 1
  m[4] = 0;
  m[5] = f;
  m[6] = 0;
  m[7] = 0;
  // Column 2
  m[8] = 0;
  m[9] = 0;
  m[10] = (far + near) * nf;
  m[11] = -1;
  // Column 3
  m[12] = 0;
  m[13] = 0;
  m[14] = 2 * far * near * nf;
  m[15] = 0;
  return m;
}
function multiply(out, a, b) {
  // Column-major matrix multiplication for WebGL
  for (let col=0; col<4; col++) {
    for (let row=0; row<4; row++) {
      out[col*4+row] = 0;
      for (let k=0; k<4; k++) {
        out[col*4+row] += a[k*4+row] * b[col*4+k];
      }
    }
  }
  return out;
}
function viewMatrix(m, eye, yaw, pitch) {
  // Calculate forward direction from yaw and pitch
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  
  // Forward vector (where camera looks)
  const fx = Math.sin(yaw) * Math.cos(pitch);
  const fy = Math.sin(pitch);
  const fz = -Math.cos(yaw) * Math.cos(pitch);
  
  // Target point
  const target = [eye[0] + fx, eye[1] + fy, eye[2] + fz];
  
  // Use lookAt
  lookAt(m, eye, target, [0, 1, 0]);
  return m;
}

function lookAt(out, eye, center, up) {
  const fx = center[0] - eye[0];
  const fy = center[1] - eye[1];
  const fz = center[2] - eye[2];
  
  // Normalize forward
  let flen = Math.sqrt(fx*fx + fy*fy + fz*fz);
  const nfx = fx / flen, nfy = fy / flen, nfz = fz / flen;
  
  // Right = forward x up
  let rx = nfy * up[2] - nfz * up[1];
  let ry = nfz * up[0] - nfx * up[2];
  let rz = nfx * up[1] - nfy * up[0];
  
  // Normalize right
  let rlen = Math.sqrt(rx*rx + ry*ry + rz*rz);
  rx /= rlen; ry /= rlen; rz /= rlen;
  
  // Up = right x forward
  const ux = ry * nfz - rz * nfy;
  const uy = rz * nfx - rx * nfz;
  const uz = rx * nfy - ry * nfx;
  
  // Build view matrix (column-major)
  out[0] = rx;   out[4] = ry;   out[8] = rz;    out[12] = -(rx*eye[0] + ry*eye[1] + rz*eye[2]);
  out[1] = ux;   out[5] = uy;   out[9] = uz;    out[13] = -(ux*eye[0] + uy*eye[1] + uz*eye[2]);
  out[2] = -nfx; out[6] = -nfy; out[10] = -nfz; out[14] = (nfx*eye[0] + nfy*eye[1] + nfz*eye[2]);
  out[3] = 0;    out[7] = 0;    out[11] = 0;    out[15] = 1;
  
  return out;
}
// Overview camera: orbit
function overviewMatrix(m, eye) {
  const target=[0,2,0];
  const f=[target[0]-eye[0],target[1]-eye[1],target[2]-eye[2]];
  const len=Math.hypot(...f);
  f[0]/=len;f[1]/=len;f[2]/=len;
  const up=[0,1,0];
  const r=[up[1]*f[2]-up[2]*f[1],up[2]*f[0]-up[0]*f[2],up[0]*f[1]-up[1]*f[0]];
  const rl=Math.hypot(...r);r[0]/=rl;r[1]/=rl;r[2]/=rl;
  const u=[f[1]*r[2]-f[2]*r[1],f[2]*r[0]-f[0]*r[2],f[0]*r[1]-f[1]*r[0]];
  identity(m);
  m[0]=r[0];m[1]=u[0];m[2]=-f[0];
  m[4]=r[1];m[5]=u[1];m[6]=-f[1];
  m[8]=r[2];m[9]=u[2];m[10]=-f[2];
  m[12]=-(r[0]*eye[0]+r[1]*eye[1]+r[2]*eye[2]);
  m[13]=-(u[0]*eye[0]+u[1]*eye[1]+u[2]*eye[2]);
  m[14]=(f[0]*eye[0]+f[1]*eye[1]+f[2]*eye[2]);
  return m;
}

// ─── GPU Buffers ─────────────────────────────────────────────────────────────
let bufOpaque = null, bufTransparent = null, bufClouds = null, bufParticles = null;
let countOpaque = 0, countTransparent = 0, countClouds = 0, countParticles = 0;

function uploadBuffer(data) {
  if (!data.length) return { buf: null, count: 0 };
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  return { buf, count: data.length / 11 };
}

function setupAttribs() {
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos,   3, gl.FLOAT, false, STRIDE, 0);
  gl.enableVertexAttribArray(aUv);
  gl.vertexAttribPointer(aUv,    2, gl.FLOAT, false, STRIDE, 12);
  gl.enableVertexAttribArray(aRow);
  gl.vertexAttribPointer(aRow,   1, gl.FLOAT, false, STRIDE, 20);
  gl.enableVertexAttribArray(aTint);
  gl.vertexAttribPointer(aTint,  3, gl.FLOAT, false, STRIDE, 24);
  gl.enableVertexAttribArray(aLight);
  gl.vertexAttribPointer(aLight, 1, gl.FLOAT, false, STRIDE, 36);
  gl.enableVertexAttribArray(aMotion);
  gl.vertexAttribPointer(aMotion,1, gl.FLOAT, false, STRIDE, 40);
}

function drawBuffer(bufObj, count) {
  if (!bufObj || !count) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, bufObj);
  setupAttribs();
  gl.drawArrays(gl.TRIANGLES, 0, count);
  
  // Check for WebGL errors
  const err = gl.getError();
  if (err !== gl.NO_ERROR) {
    console.error('[WEBGL ERROR]', err);
  }
}

// ─── World Init ───────────────────────────────────────────────────────────────
let worldReady = false;

function initWorld() {
  // layout.js populates: blocks, heights, stations, signs, effects
  // Run all structure builders
  console.log('[WORLD] Generating terrain...');
  makeTerrain();
  console.log('[WORLD] Terrain complete, blocks:', blocks.size);

  // Level the structural footprints before placing structures
  console.log('[WORLD] Building structures...');
  pavilion(CONFIG.origins.pavilion);
  cottage(CONFIG.origins.cottage);
  sanctuary(CONFIG.origins.sanctuary);
  workshop(CONFIG.origins.workshop);
  journeyGarden(CONFIG.origins.garden);
  postalStation(CONFIG.origins.post);
  landmarkOak(CONFIG.origins.oak);
  console.log('[WORLD] Structures complete, blocks:', blocks.size);

  // Scatter surface details
  console.log('[WORLD] Adding details...');
  scatterDetails();
  console.log('[WORLD] Details complete, final blocks:', blocks.size);

  return signs.map(s => s.text);
}

function scatterDetails() {
  // Coarse dirt + gravel pathways between structures
  // (layout.js already places structures; we add path blocks here)
  const paths = [
    [[0,2],[0,-5]],   // pavilion → oak
    [[0,-1],[10,-3]], // oak → workshop
    [[0,0],[-8,-7]],  // oak → cottage
    [[0,0],[2,-11]],  // oak → sanctuary
    [[0,0],[-10,4]],  // oak → garden
    [[0,0],[9,9]],    // oak → post
  ];
  for (const [[ax,az],[bx,bz]] of paths) {
    const steps = Math.ceil(Math.hypot(bx-ax, bz-az) * 2);
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const px = Math.round(ax + (bx-ax)*t);
      const pz = Math.round(az + (bz-az)*t);
      for (let o = -1; o <= 1; o++) {
        const h = elevation(px + (Math.abs(bz-az) > Math.abs(bx-ax) ? o : 0),
                            pz + (Math.abs(bx-ax) >= Math.abs(bz-az) ? o : 0));
        if (h === -100) continue;
        const nx = px + (Math.abs(bz-az) > Math.abs(bx-ax) ? o : 0);
        const nz = pz + (Math.abs(bx-ax) >= Math.abs(bz-az) ? o : 0);
        if (!blocks.has(key(nx, h-1, nz))) continue;
        const existing = blocks.get(key(nx, h-1, nz));
        if (existing && (existing.id === 'grass_block' || existing.id === 'coarse_dirt' || existing.id === 'dirt')) {
          if (o === 0) {
            place(nx, h-1, nz, random() < 0.3 ? 'gravel' : 'coarse_dirt');
          }
        }
      }
    }
  }

  // Random foliage on grass
  let foliageSeed = CONFIG.seed + 999;
  function fr() { foliageSeed = (Math.imul(foliageSeed, 1664525) + 1013904223) >>> 0; return foliageSeed / 4294967296; }

  const flowers = ['poppy', 'dandelion', 'cornflower', 'oxeye_daisy', 'short_grass', 'short_grass', 'fern'];
  for (let attempt = 0; attempt < 400; attempt++) {
    const x = Math.floor(fr() * 36) - 18;
    const z = Math.floor(fr() * 36) - 18;
    const h = elevation(x, z);
    if (h === -100) continue;
    const below = blocks.get(key(x, h-1, z));
    if (!below || below.id !== 'grass_block') continue;
    if (blocks.has(key(x, h, z))) continue;
    // Avoid placing inside structures
    if (x >= -4 && x <= 4 && z >= 10 && z <= 15) continue; // pavilion area
    const r = fr();
    if (r < 0.6) {
      place(x, h, z, flowers[Math.floor(fr() * flowers.length)]);
    }
  }

  // Stone buttons as pebbles
  for (let attempt = 0; attempt < 60; attempt++) {
    const x = Math.floor(fr() * 36) - 18;
    const z = Math.floor(fr() * 36) - 18;
    const h = elevation(x, z);
    if (h === -100) continue;
    const below = blocks.get(key(x, h-1, z));
    if (!below || (below.id !== 'grass_block' && below.id !== 'coarse_dirt' && below.id !== 'gravel')) continue;
    if (blocks.has(key(x, h, z))) continue;
    if (fr() < 0.3) place(x, h, z, 'stone_button', { face: 'floor', facing: 'east', powered: 'false' });
  }
}

// ─── Cloud Buffer ─────────────────────────────────────────────────────────────
function buildClouds(cloudRow) {
  const data = [];
  let cloudSeed = CONFIG.seed + 77;
  function cr() { cloudSeed = (Math.imul(cloudSeed, 1664525) + 1013904223) >>> 0; return cloudSeed / 4294967296; }
  for (let i = 0; i < 60; i++) {
    const cx = cr() * 300 - 150, cz = cr() * 300 - 150;
    if (Math.hypot(cx, cz) < 55) continue;
    const cy = 20 + cr() * 8;
    const w = 8 + cr() * 16, d = 5 + cr() * 10;
    const faceData = [
      // top
      [[cx,cy+1.5,cz],[cx+w,cy+1.5,cz],[cx+w,cy+1.5,cz+d],[cx,cy+1.5,cz+d]],
      // bottom
      [[cx,cy,cz+d],[cx+w,cy,cz+d],[cx+w,cy,cz],[cx,cy,cz]],
      // north
      [[cx,cy+1.5,cz],[cx,cy,cz],[cx+w,cy,cz],[cx+w,cy+1.5,cz]],
      // south
      [[cx+w,cy+1.5,cz+d],[cx+w,cy,cz+d],[cx,cy,cz+d],[cx,cy+1.5,cz+d]],
      // west
      [[cx,cy+1.5,cz+d],[cx,cy,cz+d],[cx,cy,cz],[cx,cy+1.5,cz]],
      // east
      [[cx+w,cy+1.5,cz],[cx+w,cy,cz],[cx+w,cy,cz+d],[cx+w,cy+1.5,cz+d]],
    ];
    const brightness = [1,0.85,0.9,0.9,0.95,0.95];
    const uvs = [[0,0],[1,0],[1,1],[0,1]];
    for (let f = 0; f < 6; f++) {
      const pts = faceData[f], br = brightness[f];
      for (const idx of [0,1,2,0,2,3]) {
        const p = pts[idx], u = uvs[idx];
        data.push(p[0],p[1],p[2], u[0],u[1], cloudRow, 1,1,1, br, 0);
      }
    }
  }
  return data;
}

// ─── Main init ────────────────────────────────────────────────────────────────
console.log('[INIT] Starting world initialization...');
let signTexts;
try {
  signTexts = initWorld();
  console.log('[INIT] initWorld() complete, blocks:', blocks.size, 'stations:', stations.length, 'signs:', signs.length);
} catch (err) {
  console.error('[FATAL] initWorld() failed:', err);
  alert('World generation failed: ' + err.message);
  throw err;
}

console.log('[INIT] Building texture atlas...');
buildAtlas(signTexts).then(() => {
  console.log('[ATLAS] Atlas built successfully');
  const cloudRow = Object.keys(PACK.textures).length; // row after all pack textures
  console.log('[ATLAS] Cloud row:', cloudRow, 'Total textures:', Object.keys(PACK.textures).length);
  const cloudData = buildClouds(cloudRow);
  console.log('[CLOUDS] Built', cloudData.length / 11 / 6, 'cloud quads');
  const totalRows = Object.keys(PACK.textures).length + 1 + labelSlots.size;
  console.log('[ATLAS] Total atlas rows:', totalRows);

  // Compile world geometry via mesh.js
  console.log('[MESH] Compiling world geometry...');
  let compiledData;
  try {
    compiledData = compileWorld(layer);
  } catch (err) {
    console.error('[FATAL] compileWorld() failed:', err);
    alert('Mesh compilation failed: ' + err.message);
    throw err;
  }
  const [opaqueData, cloudDataFromMesh, transparentData, particleData] = compiledData;
  console.log('[MESH] Opaque vertices:', opaqueData.length / 11, 'Transparent:', transparentData.length / 11, 'Particles:', particleData.length / 11);

  if (opaqueData.length === 0) {
    console.warn('[WARN] No opaque geometry generated!');
  }

  const o = uploadBuffer(opaqueData);
  const t = uploadBuffer(transparentData);
  const c = uploadBuffer([...cloudData, ...cloudDataFromMesh]);
  const p = uploadBuffer(particleData);

  bufOpaque = o.buf;      countOpaque = o.count;
  bufTransparent = t.buf; countTransparent = t.count;
  bufClouds = c.buf;      countClouds = c.count;
  bufParticles = p.buf;   countParticles = p.count;

  console.log('[BUFFERS] Uploaded - Opaque:', countOpaque, 'Transparent:', countTransparent, 'Clouds:', countClouds, 'Particles:', countParticles);

  // DEBUG: Log first few vertices to verify data
  if (opaqueData.length > 0) {
    console.log('[DATA] First vertex:', opaqueData.slice(0, 11));
    console.log('[DATA] Position range check - x:', opaqueData[0], 'y:', opaqueData[1], 'z:', opaqueData[2]);
  }

  gl.uniform1i(uAtlas, 0);
  gl.uniform1f(uTotalRows, totalRows);

  worldReady = true;
  console.log('[INIT] ✓✓✓ World ready! Rendering should begin. ✓✓✓');
  
  // Force a render frame
  setTimeout(() => {
    console.log('[STATUS] worldReady:', worldReady, 'countOpaque:', countOpaque);
  }, 100);
}).catch(err => {
  console.error('[FATAL] Atlas build failed:', err);
  alert('Atlas build error: ' + err.message + '\nCheck console for details.');
});

// ─── Player State ─────────────────────────────────────────────────────────────
const keys = new Set();
const dialog = document.querySelector('dialog');
const hint   = document.querySelector('#hint');
let active = false, falling = false;
let px, py, pz, yaw, pitch, vy, ground, nearStation, lastTime = 0;

function reset() {
  [px, py, pz] = CONFIG.spawn;
  yaw = 0; pitch = 0; vy = 0; ground = false; // Changed pitch from -0.1 to 0
  keys.clear(); nearStation = null; hint.textContent = '';
  console.log('[RESET] Spawn:', [px, py, pz], 'Yaw:', yaw, 'Pitch:', pitch);
}
reset();

function overview() {
  active = false; keys.clear();
  document.body.classList.remove('playing');
  if (document.pointerLockElement) document.exitPointerLock();
}
function lock() {
  if (matchMedia('(pointer:fine)').matches) canvas.requestPointerLock?.()?.catch?.(() => {});
}

document.querySelector('#enter').onclick = () => {
  reset(); active = true;
  document.body.classList.add('playing');
  document.querySelector('#guide').classList.remove('open');
  lock();
  window.justEntered = window.frameCount || 0;
  console.log('[ENTER] Entered world at frame', window.frameCount);
};
document.querySelector('#help').onclick = () => document.querySelector('#guide').classList.toggle('open');

function interact() {
  if (!active || !nearStation || dialog.open) return;
  keys.clear();
  renderStation(nearStation.name);
  dialog.showModal();
  if (document.pointerLockElement) document.exitPointerLock();
}
document.querySelector('#close').onclick = () => dialog.close();
dialog.onclose = () => { if (active) lock(); };
document.querySelector('#use').onclick = interact;

onkeydown = e => {
  if (e.code === 'Escape' && !dialog.open) { overview(); return; }
  if (active && !dialog.open) { e.preventDefault(); keys.add(e.code); if (e.code === 'KeyE') interact(); }
};
onkeyup = e => keys.delete(e.code);
onblur  = () => keys.clear();
canvas.onclick = () => { if (active && !dialog.open) lock(); };

function look(dx, dy) {
  yaw += dx * 0.0025;
  pitch = Math.max(-1.5, Math.min(1.5, pitch - dy * 0.0025));
}
onmousemove = e => { if (active && document.pointerLockElement === canvas && !falling) look(e.movementX, e.movementY); };
canvas.onpointermove = e => { if (active && e.buttons && document.pointerLockElement !== canvas) look(e.movementX, e.movementY); };
document.querySelectorAll('[data-k]').forEach(b => {
  b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); keys.add(b.dataset.k); };
  b.onlostpointercapture = () => keys.delete(b.dataset.k);
});

// ─── Physics ──────────────────────────────────────────────────────────────────
function move(dt) {
  if (falling || dialog.open) return;
  const sneaking  = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const sprinting = keys.has('ControlLeft') || keys.has('ControlRight');
  const speed = sneaking ? 1.5 : sprinting ? 6.1 : 4.3;
  const ix = +keys.has('KeyD') - +keys.has('KeyA');
  const iz = +keys.has('KeyW') - +keys.has('KeyS');
  const stepLen = dt * speed / Math.max(1, Math.hypot(ix, iz));

  for (const [axis, d] of [
    [0, (ix * Math.cos(yaw) + iz * Math.sin(yaw)) * stepLen],
    [2, (ix * Math.sin(yaw) - iz * Math.cos(yaw)) * stepLen],
  ]) {
    const q = [px, py, pz]; q[axis] += d;
    if (!collide(...q) && (!ground || !sneaking || collide(q[0], q[1] - 0.08, q[2]))) {
      [px, py, pz] = q;
    }
  }

  if (ground && keys.has('Space')) vy = 8.2;
  vy -= 23 * dt;
  const ny = py + vy * dt;
  if (collide(px, ny, pz)) {
    ground = vy < 0;
    if (ground) py = Math.floor(py + 0.001);
    vy = 0;
  } else {
    py = ny; ground = false;
  }

  nearStation = stations.find(s => Math.hypot(px - s.x, pz - s.z) < 3.5 && Math.abs(py - s.y) < 3);
  hint.textContent = nearStation ? 'E · ' + nearStation.name : '';

  if (py < CONFIG.deathY) {
    falling = true;
    document.querySelector('#death').classList.add('active');
    setTimeout(() => { reset(); falling = false; document.querySelector('#death').classList.remove('active'); }, 850);
  }
}

// ─── Render Loop ──────────────────────────────────────────────────────────────
const projMat = mat4(), viewMat = mat4(), mvpMat = mat4();
const tmpMat = mat4();

// Debug overlay
const debugDiv = document.createElement('div');
debugDiv.style.cssText = 'position:fixed;top:10px;left:10px;background:rgba(0,0,0,0.9);color:#0f0;padding:15px;font:14px monospace;z-index:10000;border:2px solid #0f0;';
document.body.appendChild(debugDiv);
let debugInterval = setInterval(() => {
  debugDiv.innerHTML = `
<b style="color:#ff0">DEBUG STATUS</b><br>
worldReady: <b>${worldReady}</b><br>
blocks: ${blocks.size}<br>
stations: ${stations.length}<br>
countOpaque: <b>${countOpaque}</b><br>
countClouds: ${countClouds}<br>
countTransparent: ${countTransparent}<br>
gl: ${gl ? '<span style="color:#0f0">OK</span>' : '<span style="color:#f00">NULL</span>'}<br>
atlas: ${atlasTextureObj ? '<span style="color:#0f0">OK</span>' : '<span style="color:#f00">NULL</span>'}<br>
${worldReady ? '<span style="color:#0f0">✓ SHOULD BE RENDERING</span>' : '<span style="color:#ff0">... loading ...</span>'}
  `.trim();
  if (worldReady && countOpaque > 0) {
    clearInterval(debugInterval);
    setTimeout(() => debugDiv.style.display = 'none', 3000);
  }
}, 200);

function frame(now) {
  requestAnimationFrame(frame);
  
  // Debug: confirm frame is running
  if (!window.frameCount) window.frameCount = 0;
  window.frameCount++;
  if (window.frameCount === 1) console.log('[FRAME] Frame loop started');
  
  if (!worldReady) {
    // Clear to blue while loading
    gl.clearColor(0.47, 0.65, 0.88, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return;
  }
  
  if (window.frameCount === 10) console.log('[FRAME] worldReady=true, rendering should start');

  try {
    if (window.frameCount === 11) console.log('[FRAME] now:', now, 'lastTime:', lastTime);
    
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

  if (active) { move(dt / 2); move(dt / 2); }

  // Resize
  const ratio = Math.min(devicePixelRatio, 1.75);
  const w = Math.round(innerWidth * ratio), h = Math.round(innerHeight * ratio);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }

  const eyeHeight = keys.has('ShiftLeft') ? 1.36 : 1.62;
  const eyeX = px, eyeY = py + eyeHeight, eyeZ = pz;

  gl.clearColor(0.47, 0.65, 0.88, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  
  if (window.frameCount === 25) {
    console.log('[GL] Depth test enabled:', gl.isEnabled(gl.DEPTH_TEST));
    console.log('[GL] Viewport:', gl.getParameter(gl.VIEWPORT));
  }

  const aspect = w / h;
  if (active) {
    perspective(projMat, 1.22, aspect, 0.1, 220); // 70 degrees FOV (Minecraft default)
    viewMatrix(viewMat, [eyeX, eyeY, eyeZ], yaw, pitch);
    
    if (window.justEntered && window.frameCount < window.justEntered + 3) {
      console.log('[ACTIVE CAMERA] Eye:', [eyeX.toFixed(2), eyeY.toFixed(2), eyeZ.toFixed(2)], 'Yaw:', yaw.toFixed(2), 'Pitch:', pitch.toFixed(2));
      // Calculate what we're looking at
      const fx = Math.sin(yaw) * Math.cos(pitch);
      const fy = Math.sin(pitch);
      const fz = -Math.cos(yaw) * Math.cos(pitch);
      console.log('[ACTIVE CAMERA] Looking at direction:', [fx.toFixed(2), fy.toFixed(2), fz.toFixed(2)]);
      console.log('[ACTIVE CAMERA] Target point:', [(eyeX + fx*10).toFixed(2), (eyeY + fy*10).toFixed(2), (eyeZ + fz*10).toFixed(2)]);
    }
  } else {
    // Overview: isometric-ish orbit around the island center
    perspective(projMat, 0.8, aspect, 0.5, 220);
    const ovAngle = -0.6 + now * 0.00003; // Start at a good angle, slow rotation
    const ovRadius = 45; // Closer to see details
    const ovEye = [Math.sin(ovAngle) * ovRadius, 35, Math.cos(ovAngle) * ovRadius];
    
    if (window.frameCount === 20) {
      console.log('[CAMERA] Overview eye:', ovEye, 'angle:', ovAngle);
      console.log('[CAMERA] Looking at: [0, 2, 0]');
      console.log('[CAMERA] Distance to target:', Math.hypot(ovEye[0], ovEye[1] - 2, ovEye[2]));
    }
    
    overviewMatrix(viewMat, ovEye);
    // Use overview eye for fog/shader
    gl.uniform3fv(uEye, ovEye);
  }
  multiply(mvpMat, projMat, viewMat);

  // Debug: check MVP matrix validity
  const mvpValid = mvpMat.every(v => isFinite(v));
  if (!mvpValid) {
    console.error('[MVP INVALID]', mvpMat);
  }
  
  if (window.frameCount === 20) {
    console.log('[MVP] First 4 values:', mvpMat.slice(0, 4));
    console.log('[MVP] Valid:', mvpValid);
    
    // Test: Transform a vertex at [0, 2, 0] (center of island) through MVP
    const testVert = [0, 2, 0, 1];
    const clipX = mvpMat[0] * testVert[0] + mvpMat[4] * testVert[1] + mvpMat[8] * testVert[2] + mvpMat[12] * testVert[3];
    const clipY = mvpMat[1] * testVert[0] + mvpMat[5] * testVert[1] + mvpMat[9] * testVert[2] + mvpMat[13] * testVert[3];
    const clipZ = mvpMat[2] * testVert[0] + mvpMat[6] * testVert[1] + mvpMat[10] * testVert[2] + mvpMat[14] * testVert[3];
    const clipW = mvpMat[3] * testVert[0] + mvpMat[7] * testVert[1] + mvpMat[11] * testVert[2] + mvpMat[15] * testVert[3];
    console.log('[CLIP TEST] Vertex [0,2,0] -> clip:', [clipX, clipY, clipZ, clipW]);
    console.log('[CLIP TEST] NDC:', [clipX/clipW, clipY/clipW, clipZ/clipW], '(should be in -1 to 1 range to be visible)');
  }
  
  if (active && window.justEntered && window.frameCount === window.justEntered + 2) {
    // Test clip position when first entering
    const testVert = [0, 2, 0, 1];
    const clipX = mvpMat[0] * testVert[0] + mvpMat[4] * testVert[1] + mvpMat[8] * testVert[2] + mvpMat[12] * testVert[3];
    const clipY = mvpMat[1] * testVert[0] + mvpMat[5] * testVert[1] + mvpMat[9] * testVert[2] + mvpMat[13] * testVert[3];
    const clipZ = mvpMat[2] * testVert[0] + mvpMat[6] * testVert[1] + mvpMat[10] * testVert[2] + mvpMat[14] * testVert[3];
    const clipW = mvpMat[3] * testVert[0] + mvpMat[7] * testVert[1] + mvpMat[11] * testVert[2] + mvpMat[15] * testVert[3];
    console.log('[ACTIVE CLIP TEST] Vertex [0,2,0] -> NDC:', [clipX/clipW, clipY/clipW, clipZ/clipW]);
  }

  gl.uniformMatrix4fv(uMvp, false, mvpMat);
  gl.uniform1f(uTime, now);
  if (active) gl.uniform3fv(uEye, [eyeX, eyeY, eyeZ]);
  gl.uniform1f(uFogStart, active ? 60 : 100);
  gl.uniform1f(uFogEnd, active ? 180 : 220);
  gl.uniform3fv(uFogColor, [0.63, 0.78, 0.94]);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, atlasTextureObj);
  
  // Verify texture is bound
  const boundTex = gl.getParameter(gl.TEXTURE_BINDING_2D);
  if (boundTex !== atlasTextureObj) {
    console.error('[TEXTURE NOT BOUND]');
  }

  // Draw order: opaque → clouds → transparent → particles
  gl.disable(gl.BLEND);
  
  drawBuffer(bufOpaque, countOpaque);
  
  drawBuffer(bufClouds, countClouds);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  drawBuffer(bufTransparent, countTransparent);
  drawBuffer(bufParticles, countParticles);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
  
  } catch (err) {
    console.error('[FRAME ERROR]', err);
    // Don't stop the render loop on error
  }
}

requestAnimationFrame(frame);
