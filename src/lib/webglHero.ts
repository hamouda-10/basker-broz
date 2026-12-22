import {
  BODY_MASK_DATA_URI,
  CLIP_HEIGHT,
  CLIP_WIDTH,
  CROP_HEIGHT,
  CROP_TOP,
  REST_GLASS_X,
  mapArrivingGlassX,
} from '../data/heroData';

export interface SceneUniforms {
  frameIndex: number; // 0..147
  leavingX: number;
  arrivingFilmedX: number;
  chamLeft: number;
  chamRight: number;
  oldTint: [number, number, number]; // [hueDeg, satFactor, brightFactor]
  newTint: [number, number, number];
  viewLeft: number; // clip px
  viewTop: number; // clip px
  viewScale: number; // screen css px per clip px
  screenWidth: number;
  screenHeight: number;
  dpr: number;
  isRest: boolean;
}

const VERT_SRC = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Implements all 9 steps of Section 7 fragment shader
const FRAG_SRC = `
precision highp float;

uniform sampler2D u_clip;
uniform sampler2D u_still;
uniform sampler2D u_mask;

uniform vec2 u_resolution;
uniform vec2 u_viewOrigin; // (viewLeft, viewTop) in clip px
uniform float u_viewScale; // device px per clip px
uniform float u_frameIndex;
uniform float u_leavingX;
uniform float u_arrivingFilmedX;
uniform float u_arrivingShownX;
uniform vec2 u_chamBounds; // (left, right)
uniform vec3 u_oldTint;
uniform vec3 u_newTint;
uniform float u_isRest;

const float CLIP_W = 1920.0;
const float CLIP_H = 1080.0;
const float CROP_TOP = 190.0;
const float CROP_H = 660.0;
const float REST_X = 1179.5;
const float MASK_W = 1152.0;
const float MASK_H = 702.0;
const float TILE_W = 96.0;
const float TILE_H = 54.0;

float glassHalfWidth(float cy) {
  float t = clamp((cy - 205.0) / (838.0 - 205.0), 0.0, 1.0);
  return mix(163.0, 141.0, t) + 3.0;
}

float insideGlass(float cx, float cy, float centerX) {
  if (cy < 200.0 || cy > 842.0) return 0.0;
  float hw = glassHalfWidth(cy);
  float dist = abs(cx - centerX);
  return 1.0 - smoothstep(hw - 1.5, hw + 1.5, dist);
}

vec3 rgbToHsl(vec3 c) {
  float maxC = max(c.r, max(c.g, c.b));
  float minC = min(c.r, min(c.g, c.b));
  float delta = maxC - minC;
  float l = 0.5 * (maxC + minC);
  float s = 0.0;
  float h = 0.0;
  if (delta > 0.0001) {
    s = delta / (1.0 - abs(2.0 * l - 1.0));
    if (maxC == c.r) h = mod((c.g - c.b) / delta, 6.0);
    else if (maxC == c.g) h = (c.b - c.r) / delta + 2.0;
    else h = (c.r - c.g) / delta + 4.0;
    h *= 60.0;
    if (h < 0.0) h += 360.0;
  }
  return vec3(h, s, l);
}

vec3 hueToRgb(float hueDeg) {
  float h = mod(hueDeg, 360.0) / 60.0;
  float x = 1.0 - abs(mod(h, 2.0) - 1.0);
  if (h < 1.0) return vec3(1.0, x, 0.0);
  if (h < 2.0) return vec3(x, 1.0, 0.0);
  if (h < 3.0) return vec3(0.0, 1.0, x);
  if (h < 4.0) return vec3(0.0, x, 1.0);
  if (h < 5.0) return vec3(x, 0.0, 1.0);
  return vec3(1.0, 0.0, x);
}

vec3 hsvToRgb(float hDeg, float s, float v) {
  vec3 rgb = hueToRgb(hDeg);
  return v * mix(vec3(1.0), rgb, s);
}

float readMask(float cx, float cy) {
  float idx = floor(u_frameIndex + 0.5);
  float col = mod(idx, 12.0);
  float row = floor(idx / 12.0);
  float mx = (col * TILE_W + clamp(cx, 0.0, CLIP_W - 1.0) / 20.0) / MASK_W;
  float my = (row * TILE_H + clamp(cy, 0.0, CLIP_H - 1.0) / 20.0) / MASK_H;
  return texture2D(u_mask, vec2(mx, my)).r;
}

vec4 sampleClip(float cx, float cy) {
  float u = cx / CLIP_W;
  float v = (cy - CROP_TOP) / CROP_H;
  if (u < 0.0 || u > 1.0 || v < 0.0 || v > 1.0) return vec4(0.0, 1.0, 0.0, 0.0);
  return texture2D(u_clip, vec2(u, v));
}

vec4 sampleStill(float cx, float cy) {
  float u = cx / CLIP_W;
  float v = (cy - CROP_TOP) / CROP_H;
  if (u < 0.0 || u > 1.0 || v < 0.0 || v > 1.0) return vec4(0.0, 1.0, 0.0, 0.0);
  return texture2D(u_still, vec2(u, v));
}

// Mirror right side of glass in the still where chameleon foot covers left side
vec4 sampleStillGlass(float localX, float cy) {
  float sx = REST_X + localX;
  if (localX < 0.0 && cy > 300.0 && cy < 790.0) {
    // Smoothly mirror right half of the glass to avoid chameleon foot artifact
    sx = REST_X + abs(localX);
  }
  return sampleStill(sx, cy);
}

vec3 despill(vec3 c) {
  float mrb = max(c.r, c.b);
  float mrb2 = max(0.95 * c.r, c.b);
  float cap = mix(mrb, mrb2, 0.70);
  return vec3(c.r, min(c.g, cap), c.b);
}

float keyAlpha(vec3 raw) {
  float d = raw.g - max(raw.r, raw.b);
  return 1.0 - smoothstep(0.05, 0.30, d);
}

vec3 recolor(vec3 c, vec3 tint) {
  float maxC = max(c.r, max(c.g, c.b));
  float minC = min(c.r, min(c.g, c.b));
  float sat = maxC > 0.001 ? (maxC - minC) / maxC : 0.0;
  float w = smoothstep(0.12, 0.35, sat);
  float newSat = clamp(sat * tint.y, 0.0, 1.0);
  float newVal = min(1.0, maxC * mix(1.0, tint.z, w));
  vec3 target = hsvToRgb(tint.x, newSat, newVal);
  return mix(c, target, w);
}

vec3 blendTint(vec3 a, vec3 b, float t) {
  float dHue = mod(b.x - a.x + 540.0, 360.0) - 180.0;
  float h = mod(a.x + dHue * t + 360.0, 360.0);
  return vec3(h, mix(a.y, b.y, t), mix(a.z, b.z, t));
}

void main() {
  vec2 fragTopLeft = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y);
  float cx = u_viewOrigin.x + fragTopLeft.x / u_viewScale;
  float cy = u_viewOrigin.y + fragTopLeft.y / u_viewScale;

  if (cx < -300.0 || cx > CLIP_W + 300.0 || cy < CROP_TOP - 10.0 || cy > CROP_H + CROP_TOP + 60.0) {
    gl_FragColor = vec4(0.0);
    return;
  }

  // Layer accumulator (premultiplied alpha)
  vec3 outRgb = vec3(0.0);
  float outA = 0.0;

  // --- Step 7: Floor shadow ---
  float shadowA = 0.0;
  if (cy >= 812.0 && cy <= 858.0) {
    float verticalFade = 1.0 - smoothstep(834.0, 852.0, cy);
    float topFade = smoothstep(812.0, 828.0, cy);

    // Shadow under leaving glass
    if (u_leavingX > -220.0 && u_leavingX < CLIP_W + 220.0) {
      float dxL = abs(cx - u_leavingX);
      shadowA = max(shadowA, (1.0 - smoothstep(105.0, 195.0, dxL)) * 0.30 * verticalFade * topFade);
    }
    // Shadow under arriving glass
    if (u_arrivingShownX > -220.0 && u_arrivingShownX < CLIP_W + 220.0) {
      float dxA = abs(cx - u_arrivingShownX);
      shadowA = max(shadowA, (1.0 - smoothstep(105.0, 195.0, dxA)) * 0.30 * verticalFade * topFade);
    }
    // Wide soft shadow under chameleon body
    float chamCenter = 0.5 * (u_chamBounds.x + u_chamBounds.y);
    float chamHalf = max(80.0, 0.5 * (u_chamBounds.y - u_chamBounds.x));
    float dxC = abs(cx - chamCenter);
    float bodyShadow = (1.0 - smoothstep(chamHalf * 0.35, chamHalf * 1.15, dxC)) * 0.14 * verticalFade * topFade;
    shadowA = max(shadowA, bodyShadow);

    // Fine contact shadow sampled sideways near y=820
    float sumA = 0.0;
    for (int i = -2; i <= 2; i++) {
      float sx = cx + float(i) * 28.0;
      float m = readMask(sx, 818.0);
      sumA += m;
    }
    float contact = (sumA / 5.0) * 0.24 * verticalFade * topFade;
    shadowA = max(shadowA, contact);
  }

  vec3 shadowCol = vec3(0.22, 0.08, 0.03);
  outRgb = shadowCol * shadowA;
  outA = shadowA;

  // --- Glasses (drawn behind chameleon body so foot/body walks in front or behind naturally) ---
  float mLeaving = insideGlass(cx, cy, u_leavingX);
  float mArriving = insideGlass(cx, cy, u_arrivingShownX);
  float inFilmedArriving = insideGlass(cx, cy, u_arrivingFilmedX);

  // Sample arriving glass (shown at closer x)
  if (mArriving > 0.01 && u_arrivingFilmedX < 2500.0 && u_isRest < 0.5) {
    float localX = cx - u_arrivingShownX;
    float srcX = u_arrivingFilmedX + localX;
    vec4 rawClip = sampleClip(srcX, cy);
    vec4 rawStill = sampleStillGlass(localX, cy);
    float blendClip = smoothstep(1640.0, 1745.0, u_arrivingFilmedX);
    // Inside clip: blendClip goes from 1 when fully inside to 0 when partly outside right edge
    float useClip = 1.0 - blendClip;
    vec4 raw = mix(rawStill, rawClip, clamp(useClip, 0.0, 1.0));
    float a = keyAlpha(raw.rgb) * mArriving;
    // Keep glass mostly opaque inside its silhouette
    a = max(a, mArriving * 0.92 * smoothstep(202.0, 210.0, cy) * (1.0 - smoothstep(834.0, 840.0, cy)));
    vec3 col = recolor(despill(raw.rgb), u_newTint);

    // Step 8: Glass rim lines and faint veil
    float hw = glassHalfWidth(cy) - 3.0;
    float insideW = 1.0 - smoothstep(hw - 2.0, hw, abs(localX));
    float rim1 = exp(-pow((cy - 204.5) / 1.8, 2.0)) * 0.62 * insideW;
    float rim2 = exp(-pow((cy - 212.5) / 1.6, 2.0)) * 0.25 * insideW;
    float veil = (1.0 - smoothstep(205.0, 260.0, cy)) * 0.09 * insideW * smoothstep(203.0, 206.0, cy);
    col = clamp(col + vec3(rim1 + rim2 + veil), 0.0, 1.0);

    outRgb = mix(outRgb, col * a, a) + outRgb * (1.0 - a);
    outA = a + outA * (1.0 - a);
  }

  // Sample leaving glass
  if (mLeaving > 0.01) {
    float localX = cx - u_leavingX;
    float srcX = u_leavingX + localX;
    vec4 rawClip = sampleClip(srcX, cy);
    vec4 rawStill = sampleStillGlass(localX, cy);
    float useClip = u_isRest > 0.5 ? 0.0 : smoothstep(175.0, 280.0, u_leavingX);
    vec4 raw = mix(rawStill, rawClip, useClip);
    float a = keyAlpha(raw.rgb) * mLeaving;
    a = max(a, mLeaving * 0.92 * smoothstep(202.0, 210.0, cy) * (1.0 - smoothstep(834.0, 840.0, cy)));
    vec3 col = recolor(despill(raw.rgb), u_oldTint);

    // Step 8: Glass rim lines & veil
    float hw = glassHalfWidth(cy) - 3.0;
    float insideW = 1.0 - smoothstep(hw - 2.0, hw, abs(localX));
    float rim1 = exp(-pow((cy - 204.5) / 1.8, 2.0)) * 0.62 * insideW;
    float rim2 = exp(-pow((cy - 212.5) / 1.6, 2.0)) * 0.25 * insideW;
    float veil = (1.0 - smoothstep(205.0, 260.0, cy)) * 0.09 * insideW * smoothstep(203.0, 206.0, cy);
    col = clamp(col + vec3(rim1 + rim2 + veil), 0.0, 1.0);

    outRgb = col * a + outRgb * (1.0 - a);
    outA = a + outA * (1.0 - a);
  }

  // --- Chameleon body ---
  if (cx >= 0.0 && cx <= CLIP_W && cy >= CROP_TOP && cy <= CROP_TOP + CROP_H) {
    vec4 raw = u_isRest > 0.5 ? sampleStill(cx, cy) : sampleClip(cx, cy);
    float baseA = keyAlpha(raw.rgb);
    float maskVal = readMask(cx, cy);
    float maskA = smoothstep(0.25, 0.75, maskVal);

    float maxC = max(raw.r, max(raw.g, raw.b));
    float warm = smoothstep(0.07, 0.15, raw.r - raw.b);
    float dark = 1.0 - smoothstep(0.16, 0.26, maxC);
    float hazeFilter = max(warm, dark);

    // Hide filmed arriving glass where it really was (outside the body mask)
    float hideFilmedGlass = (inFilmedArriving > 0.5 && u_arrivingFilmedX > 1250.0 && maskVal < 0.5) ? 0.0 : 1.0;

    float bodyA = baseA * maskA * hazeFilter * hideFilmedGlass;

    // On rest frame, allow the crisp front foot resting on the glass edge
    if (u_isRest > 0.5 && mLeaving > 0.01 && maskVal > 0.35 && warm > 0.5) {
      bodyA = max(bodyA, baseA * maskA);
    }

    if (bodyA > 0.01) {
      // Step 6: Skin color change head-to-tail
      float q = clamp((u_frameIndex - 26.0) / 80.0, 0.0, 1.0);
      float span = max(120.0, u_chamBounds.y - u_chamBounds.x);
      float u = clamp((u_chamBounds.y - cx) / span, 0.0, 1.0); // 0 nose (right), 1 tail (left)
      float skinMix = u_isRest > 0.5 ? 0.0 : smoothstep(0.2 * u, 0.2 * u + 0.8, q);
      vec3 skinTint = blendTint(u_oldTint, u_newTint, skinMix);

      vec3 bodyCol = recolor(despill(raw.rgb), skinTint);

      // Blend chameleon over glass/shadow
      float isBehindGlass = (mLeaving > 0.5 && cx > u_leavingX - 105.0 && cx < u_leavingX + 105.0 && cy > 250.0 && cy < 720.0 && u_frameIndex > 4.0 && u_frameIndex < 72.0) ? 0.45 : 1.0;
      float effA = bodyA * isBehindGlass;
      outRgb = bodyCol * effA + outRgb * (1.0 - effA);
      outA = effA + outA * (1.0 - effA);
    }
  }

  gl_FragColor = vec4(outRgb, clamp(outA, 0.0, 1.0));
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type);
  if (!s) throw new Error('Unable to create shader');
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(`Shader compile error: ${info}`);
  }
  return s;
}

export class BaskerWebGLRenderer {
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private clipTex: WebGLTexture | null = null;
  private stillTex: WebGLTexture | null = null;
  private maskTex: WebGLTexture | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  public ready = false;
  public stillReady = false;

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    if (!gl) return;
    this.gl = gl;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(`Program link error: ${gl.getProgramInfoLog(prog)}`);
    }
    this.program = prog;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);

    this.clipTex = this.createTexture(0);
    this.stillTex = this.createTexture(1);
    this.maskTex = this.createTexture(2);

    const names = [
      'u_clip',
      'u_still',
      'u_mask',
      'u_resolution',
      'u_viewOrigin',
      'u_viewScale',
      'u_frameIndex',
      'u_leavingX',
      'u_arrivingFilmedX',
      'u_arrivingShownX',
      'u_chamBounds',
      'u_oldTint',
      'u_newTint',
      'u_isRest',
    ];
    for (const n of names) {
      this.uniforms[n] = gl.getUniformLocation(prog, n);
    }

    gl.uniform1i(this.uniforms.u_clip, 0);
    gl.uniform1i(this.uniforms.u_still, 1);
    gl.uniform1i(this.uniforms.u_mask, 2);
  }

  private createTexture(unit: number): WebGLTexture | null {
    const gl = this.gl;
    if (!gl) return null;
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // 1x1 transparent seed
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([0, 0, 0, 0])
    );
    return tex;
  }

  public async loadMaskAndStill(stillImg: HTMLImageElement): Promise<void> {
    if (!this.gl) return;
    const gl = this.gl;

    // Upload cropped still (1920x660)
    const off = document.createElement('canvas');
    off.width = CLIP_WIDTH;
    off.height = CROP_HEIGHT;
    const ctx = off.getContext('2d');
    if (ctx) {
      ctx.drawImage(stillImg, 0, CROP_TOP, CLIP_WIDTH, CROP_HEIGHT, 0, 0, CLIP_WIDTH, CROP_HEIGHT);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.stillTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
      // Seed clip texture with still crop as well
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.clipTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
    }

    // Load body mask PNG
    const maskImg = new Image();
    maskImg.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      maskImg.onload = () => resolve();
      maskImg.onerror = () => reject(new Error('Mask load error'));
      maskImg.src = BODY_MASK_DATA_URI;
    });

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, maskImg);

    this.stillReady = true;
    this.ready = true;
  }

  public uploadFrame(source: ImageBitmap | HTMLCanvasElement): void {
    const gl = this.gl;
    if (!gl || !this.clipTex) return;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.clipTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  }

  public render(u: SceneUniforms): void {
    const gl = this.gl;
    if (!gl || !this.program || !this.stillReady) return;

    const pw = Math.max(1, Math.round(u.screenWidth * u.dpr));
    const ph = Math.max(1, Math.round(u.screenHeight * u.dpr));
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }

    gl.viewport(0, 0, pw, ph);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);

    const arrivingShownX = u.arrivingFilmedX < 2500 ? mapArrivingGlassX(u.arrivingFilmedX) : 3600;

    gl.uniform2f(this.uniforms.u_resolution, pw, ph);
    gl.uniform2f(this.uniforms.u_viewOrigin, u.viewLeft, u.viewTop);
    gl.uniform1f(this.uniforms.u_viewScale, u.viewScale * u.dpr);
    gl.uniform1f(this.uniforms.u_frameIndex, u.frameIndex);
    gl.uniform1f(this.uniforms.u_leavingX, u.leavingX);
    gl.uniform1f(this.uniforms.u_arrivingFilmedX, u.arrivingFilmedX);
    gl.uniform1f(this.uniforms.u_arrivingShownX, arrivingShownX);
    gl.uniform2f(this.uniforms.u_chamBounds, u.chamLeft, u.chamRight);
    gl.uniform3f(this.uniforms.u_oldTint, u.oldTint[0], u.oldTint[1], u.oldTint[2]);
    gl.uniform3f(this.uniforms.u_newTint, u.newTint[0], u.newTint[1], u.newTint[2]);
    gl.uniform1f(this.uniforms.u_isRest, u.isRest ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  public dispose(): void {
    const gl = this.gl;
    if (!gl) return;
    if (this.clipTex) gl.deleteTexture(this.clipTex);
    if (this.stillTex) gl.deleteTexture(this.stillTex);
    if (this.maskTex) gl.deleteTexture(this.maskTex);
    if (this.program) gl.deleteProgram(this.program);
  }
}

// Helper: recolor a single RGB pixel on CPU for card glass canvases
function recolorPixel(
  r: number,
  g: number,
  b: number,
  tint: [number, number, number]
): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  // Despill
  const mrb = Math.max(rn, bn);
  const mrb2 = Math.max(0.95 * rn, bn);
  const gDesp = Math.min(gn, mrb * 0.3 + mrb2 * 0.7);

  const maxC = Math.max(rn, gDesp, bn);
  const minC = Math.min(rn, gDesp, bn);
  const sat = maxC > 0.001 ? (maxC - minC) / maxC : 0;
  const t = Math.max(0, Math.min(1, (sat - 0.12) / (0.35 - 0.12)));
  const w = t * t * (3 - 2 * t);

  const newSat = Math.max(0, Math.min(1, sat * tint[1]));
  const newVal = Math.min(1, maxC * (1 + (tint[2] - 1) * w));

  const h = (((tint[0] % 360) + 360) % 360) / 60;
  const x = 1 - Math.abs((h % 2) - 1);
  let hr = 0,
    hg = 0,
    hb = 0;
  if (h < 1) {
    hr = 1;
    hg = x;
  } else if (h < 2) {
    hr = x;
    hg = 1;
  } else if (h < 3) {
    hg = 1;
    hb = x;
  } else if (h < 4) {
    hg = x;
    hb = 1;
  } else if (h < 5) {
    hr = x;
    hb = 1;
  } else {
    hr = 1;
    hb = x;
  }

  const tr = newVal * (1 + (hr - 1) * newSat);
  const tg = newVal * (1 + (hg - 1) * newSat);
  const tb = newVal * (1 + (hb - 1) * newSat);

  return [
    Math.round(Math.max(0, Math.min(1, rn + (tr - rn) * w)) * 255),
    Math.round(Math.max(0, Math.min(1, gDesp + (tg - gDesp) * w)) * 255),
    Math.round(Math.max(0, Math.min(1, bn + (tb - bn) * w)) * 255),
  ];
}

// Draws the still's glass recolored to a tea's tint into a 156x304 canvas with Arabic labels
export function renderCardGlassCanvas(
  canvas: HTMLCanvasElement,
  stillImg: HTMLImageElement,
  tint: [number, number, number],
  line1: string,
  line2: string,
  labelColor: string
): void {
  const W = 156;
  const H = 304;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, W, H);

  // Extract glass region centered around REST_GLASS_X (1179.5) from y=202..840
  const srcW = 340;
  const srcH = 638;
  const sx = REST_GLASS_X - srcW / 2;
  const sy = 202;

  const temp = document.createElement('canvas');
  temp.width = W;
  temp.height = H;
  const tctx = temp.getContext('2d');
  if (!tctx) return;
  tctx.drawImage(stillImg, sx, sy, srcW, srcH, 0, 0, W, H);

  // Mirror right side over left where chameleon foot sits in still image
  const rightCopy = document.createElement('canvas');
  rightCopy.width = W / 2;
  rightCopy.height = H;
  const rctx = rightCopy.getContext('2d');
  if (rctx) {
    rctx.translate(W / 2, 0);
    rctx.scale(-1, 1);
    rctx.drawImage(temp, W / 2, 0, W / 2, H, 0, 0, W / 2, H);
    tctx.save();
    tctx.beginPath();
    tctx.rect(0, 46, W / 2 + 2, H - 64);
    tctx.clip();
    tctx.drawImage(rightCopy, 0, 0);
    tctx.restore();
  }

  const imgData = tctx.getImageData(0, 0, W, H);
  const data = imgData.data;

  for (let y = 0; y < H; y++) {
    const t = y / H;
    const halfW = (163 + (141 - 163) * t) * (W / srcW);
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      const dist = Math.abs(x - W / 2);
      if (dist > halfW + 1.5 || y < 2 || y > H - 2) {
        data[idx + 3] = 0;
        continue;
      }
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      // Green screen key + silhouette alpha
      const d = (g - Math.max(r, b)) / 255;
      const edgeA = 1 - Math.max(0, Math.min(1, (dist - (halfW - 1.5)) / 3));
      const keyA = 1 - Math.max(0, Math.min(1, (d - 0.05) / 0.25));
      const a = Math.max(keyA, 0.92 * edgeA) * edgeA;
      const [nr, ng, nb] = recolorPixel(r, g, b, tint);
      data[idx] = nr;
      data[idx + 1] = ng;
      data[idx + 2] = nb;
      data[idx + 3] = Math.round(a * 255);
    }
  }

  tctx.putImageData(imgData, 0, 0);
  ctx.drawImage(temp, 0, 0);

  // Subtle rim line & veil at top
  const veilGrad = ctx.createLinearGradient(0, 2, 0, 32);
  veilGrad.addColorStop(0, 'rgba(255,255,255,0.28)');
  veilGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = veilGrad;
  ctx.fillRect(6, 2, W - 12, 30);

  ctx.strokeStyle = 'rgba(255,255,255,0.62)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(8, 3);
  ctx.lineTo(W - 8, 3);
  ctx.stroke();

  // Paint crisp Arabic glass labels
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = labelColor;
  ctx.shadowColor = 'rgba(35, 12, 5, 0.22)';
  ctx.shadowBlur = 4;

  ctx.font = '700 22px "Aref Ruqaa", serif';
  ctx.fillText(line1, W / 2, 108);
  ctx.fillText(line2, W / 2, 136);

  ctx.shadowBlur = 2;
  ctx.font = '700 14px "Tajawal", sans-serif';
  ctx.fillText('باسكر', W / 2, 222);
  ctx.fillText('بروز', W / 2, 239);
}

// Helper: draw a tasteful CSS/Canvas glass fallback if remote image hasn't loaded yet
export function renderFallbackGlassCanvas(
  canvas: HTMLCanvasElement,
  tint: [number, number, number],
  line1: string,
  line2: string,
  labelColor: string
): void {
  const W = 156;
  const H = 304;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, W, H);
  const hue = tint[0];
  const sat = Math.round(Math.min(100, 62 * tint[1]));
  const litTop = Math.round(Math.min(82, 42 * tint[2]));
  const litBot = Math.round(Math.max(18, 28 * tint[2]));

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(10, 6);
  ctx.lineTo(W - 10, 6);
  ctx.lineTo(W - 22, H - 8);
  ctx.quadraticCurveTo(W / 2, H - 1, 22, H - 8);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, 6, 0, H);
  grad.addColorStop(0, `hsl(${hue}, ${sat}%, ${litTop + 10}%)`);
  grad.addColorStop(0.5, `hsl(${hue}, ${sat}%, ${litTop}%)`);
  grad.addColorStop(1, `hsl(${hue}, ${sat}%, ${litBot}%)`);
  ctx.fillStyle = grad;
  ctx.fill();

  // Ice highlights
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.roundRect(28, 32, 36, 36, 8);
  ctx.roundRect(82, 44, 42, 42, 8);
  ctx.roundRect(48, 86, 38, 38, 8);
  ctx.fill();

  // Glass edge highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22, 12);
  ctx.lineTo(31, H - 18);
  ctx.stroke();
  ctx.restore();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = labelColor;
  ctx.font = '700 22px "Aref Ruqaa", serif';
  ctx.fillText(line1, W / 2, 114);
  ctx.fillText(line2, W / 2, 142);

  ctx.font = '700 14px "Tajawal", sans-serif';
  ctx.fillText('باسكر', W / 2, 226);
  ctx.fillText('بروز', W / 2, 243);
}
