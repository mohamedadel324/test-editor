import type { EditSettings, HistogramData, HslBandKey } from '../types/editor';
import { buildCurveLutTexture } from '../utils/spline';

const VERTEX_SHADER = `#version 300 es
precision highp float;

in vec2 a_position;
in vec2 a_texCoord;

out vec2 v_texCoord;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
  v_texCoord = a_texCoord;
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform sampler2D u_image;
uniform sampler2D u_curveLut;

uniform vec2 u_texelSize;
uniform vec2 u_resolution;

// Basic
uniform float u_exposure;
uniform float u_contrast;
uniform float u_highlights;
uniform float u_shadows;
uniform float u_whites;
uniform float u_blacks;

// Color
uniform float u_temperature;
uniform float u_tint;
uniform float u_vibrance;
uniform float u_saturation;

// Presence
uniform float u_clarity;
uniform float u_dehaze;
uniform float u_sharpen;

// HSL (8 bands: red, orange, yellow, green, aqua, blue, purple, magenta)
uniform vec3 u_hsl[8];

// Split Toning / Color Grading
uniform float u_shadowHue;
uniform float u_shadowSat;
uniform float u_highlightHue;
uniform float u_highlightSat;
uniform float u_gradingBalance;

// Vignette & Grain
uniform float u_vignetteAmount;
uniform float u_vignetteMidpoint;
uniform float u_vignetteFeather;
uniform float u_grainAmount;
uniform float u_grainSize;

// Transform & Crop (used in export or preview)
uniform vec4 u_crop; // x, y, w, h
uniform float u_straightenRad;
uniform float u_rotate90; // 0, 1, 2, 3
uniform vec2 u_flip; // (flipH, flipV) 1.0 or -1.0
uniform float u_aspect; // image width / height
uniform float u_applyCrop; // 1.0 when exporting/cropped preview, 0.0 when in crop-edit mode

// View options
uniform float u_splitX; // -1.0 = disabled, 0..1 = split position
uniform float u_showClipping; // 1.0 = show shadow/highlight clipping

in vec2 v_texCoord;
out vec4 outColor;

// --- Helpers ---
vec3 srgbToLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}

vec3 linearToSrgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

float luminance(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

vec3 rgb2hsl(vec3 c) {
  float maxC = max(max(c.r, c.g), c.b);
  float minC = min(min(c.r, c.g), c.b);
  float l = (maxC + minC) * 0.5;
  float s = 0.0;
  float h = 0.0;
  if (maxC != minC) {
    float d = maxC - minC;
    s = l > 0.5 ? d / (2.0 - maxC - minC) : d / (maxC + minC);
    if (maxC == c.r) {
      h = (c.g - c.b) / d + (c.g < c.b ? 6.0 : 0.0);
    } else if (maxC == c.g) {
      h = (c.b - c.r) / d + 2.0;
    } else {
      h = (c.r - c.g) / d + 4.0;
    }
    h /= 6.0;
  }
  return vec3(h, s, l);
}

float hue2rgb(float p, float q, float t) {
  if (t < 0.0) t += 1.0;
  if (t > 1.0) t -= 1.0;
  if (t < 1.0 / 6.0) return p + (q - p) * 6.0 * t;
  if (t < 0.5) return q;
  if (t < 2.0 / 3.0) return p + (q - p) * (2.0 / 3.0 - t) * 6.0;
  return p;
}

vec3 hsl2rgb(vec3 hsl) {
  float h = hsl.x;
  float s = hsl.y;
  float l = hsl.z;
  if (s <= 0.0001) return vec3(l);
  float q = l < 0.5 ? l * (1.0 + s) : l + s - l * s;
  float p = 2.0 * l - q;
  return vec3(
    hue2rgb(p, q, h + 1.0 / 3.0),
    hue2rgb(p, q, h),
    hue2rgb(p, q, h - 1.0 / 3.0)
  );
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 transformUV(vec2 uv) {
  vec2 p = uv;
  if (u_applyCrop > 0.5) {
    p = u_crop.xy + p * u_crop.zw;
  }

  // Center around (0.5, 0.5)
  p -= 0.5;

  // Flip
  p *= u_flip;

  // Rotate 90-deg steps
  int r = int(u_rotate90 + 0.5);
  if (r == 1) {
    p = vec2(-p.y, p.x);
  } else if (r == 2) {
    p = vec2(-p.x, -p.y);
  } else if (r == 3) {
    p = vec2(p.y, -p.x);
  }

  // Straighten
  if (abs(u_straightenRad) > 0.0001) {
    float c = cos(u_straightenRad);
    float s = sin(u_straightenRad);
    p.x *= u_aspect;
    p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
    p.x /= u_aspect;
  }

  return p + 0.5;
}

void main() {
  vec2 uv = transformUV(v_texCoord);

  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    outColor = vec4(0.06, 0.06, 0.07, 1.0);
    return;
  }

  vec4 texel = texture(u_image, uv);
  vec3 origRgb = texel.rgb;

  // Before / After split check
  if (u_splitX >= 0.0 && v_texCoord.x < u_splitX) {
    outColor = vec4(origRgb, texel.a);
    return;
  }

  // 1. Convert to Linear
  vec3 col = srgbToLinear(origRgb);

  // 2. White Balance (Temperature & Tint)
  float temp = u_temperature * 0.0055;
  float tint = u_tint * 0.0045;
  vec3 wbMult = vec3(
    1.0 + temp + tint * 0.35,
    1.0 - tint * 0.65,
    1.0 - temp + tint * 0.35
  );
  col *= max(wbMult, vec3(0.15));

  // 3. Exposure (EV stops)
  col *= exp2(u_exposure);

  // 4. Dehaze (atmospheric dark-channel inspired contrast + saturation)
  if (abs(u_dehaze) > 0.01) {
    float dh = u_dehaze * 0.01;
    float minCh = min(min(col.r, col.g), col.b);
    float hazeEst = clamp(minCh, 0.0, 0.7);
    if (dh > 0.0) {
      col = (col - hazeEst * dh * 0.32) / max(1.0 - dh * 0.32, 0.25);
    } else {
      col = mix(col, vec3(0.75), -dh * 0.35);
    }
    col = max(col, vec3(0.0));
  }

  // 5. Clarity & Sharpening (spatial local contrast)
  if (abs(u_clarity) > 0.01 || u_sharpen > 0.01) {
    vec2 step1 = u_texelSize * 1.5;
    vec2 step2 = u_texelSize * 4.5;
    vec3 blurFine = (
      srgbToLinear(texture(u_image, uv + vec2(step1.x, 0.0)).rgb) +
      srgbToLinear(texture(u_image, uv - vec2(step1.x, 0.0)).rgb) +
      srgbToLinear(texture(u_image, uv + vec2(0.0, step1.y)).rgb) +
      srgbToLinear(texture(u_image, uv - vec2(0.0, step1.y)).rgb)
    ) * 0.25 * max(wbMult, vec3(0.15)) * exp2(u_exposure);

    if (u_sharpen > 0.01) {
      float sh = u_sharpen * 0.012;
      col += (col - blurFine) * sh;
    }

    if (abs(u_clarity) > 0.01) {
      vec3 blurWide = (
        srgbToLinear(texture(u_image, uv + vec2(step2.x, step2.y)).rgb) +
        srgbToLinear(texture(u_image, uv + vec2(-step2.x, step2.y)).rgb) +
        srgbToLinear(texture(u_image, uv + vec2(step2.x, -step2.y)).rgb) +
        srgbToLinear(texture(u_image, uv + vec2(-step2.x, -step2.y)).rgb)
      ) * 0.25 * max(wbMult, vec3(0.15)) * exp2(u_exposure);
      float l = luminance(col);
      float midMask = 1.0 - abs(clamp(l, 0.0, 1.0) * 2.0 - 1.0);
      col += (col - blurWide) * (u_clarity * 0.008) * (0.4 + 0.6 * midMask);
    }
    col = max(col, vec3(0.0));
  }

  // Convert to perceptual space (soft-clipped) for tonal & curve shaping
  col = col / (1.0 + max(col - 1.0, 0.0) * 0.12);
  vec3 srgb = linearToSrgb(col);

  // 6. Highlights & Shadows (luminance-masked)
  float luma = luminance(srgb);
  float shadowMask = pow(1.0 - clamp(luma, 0.0, 1.0), 1.8);
  float highlightMask = pow(clamp(luma, 0.0, 1.0), 1.8);

  if (abs(u_shadows) > 0.01) {
    float sAmt = u_shadows * 0.0065;
    srgb += sAmt * shadowMask * (1.0 - srgb);
  }
  if (abs(u_highlights) > 0.01) {
    float hAmt = u_highlights * 0.0065;
    srgb += hAmt * highlightMask * srgb;
  }

  // 7. Whites & Blacks
  float blackPt = -u_blacks * 0.0018;
  float whitePt = 1.0 - u_whites * 0.0018;
  srgb = (srgb - blackPt) / max(whitePt - blackPt, 0.05);

  // 8. Contrast (S-curve around 0.5)
  if (abs(u_contrast) > 0.01) {
    float c = u_contrast * 0.01;
    float factor = (c >= 0.0) ? (1.0 + c * 1.15) : (1.0 / (1.0 - c * 1.15));
    srgb = (srgb - 0.5) * factor + 0.5;
  }

  srgb = clamp(srgb, 0.0, 1.0);

  // 9. Tone Curve LUT (Master RGB + per-channel R, G, B)
  float rC = texture(u_curveLut, vec2(srgb.r, 0.5)).r;
  float gC = texture(u_curveLut, vec2(srgb.g, 0.5)).g;
  float bC = texture(u_curveLut, vec2(srgb.b, 0.5)).b;
  srgb = vec3(
    texture(u_curveLut, vec2(rC, 0.5)).a,
    texture(u_curveLut, vec2(gC, 0.5)).a,
    texture(u_curveLut, vec2(bC, 0.5)).a
  );

  // 10. HSL Selective Color Mixer (8 bands)
  vec3 hsl = rgb2hsl(srgb);
  if (hsl.y > 0.002) {
    // Centers in [0..1]: Red=0, Orange=30/360, Yellow=60/360, Green=120/360, Aqua=180/360, Blue=240/360, Purple=275/360, Magenta=315/360
    float centers[8] = float[8](0.0, 0.0833, 0.1667, 0.3333, 0.50, 0.6667, 0.7639, 0.875);
    float widths[8]  = float[8](0.095, 0.085, 0.11, 0.16, 0.16, 0.14, 0.11, 0.12);

    float hShift = 0.0;
    float sShift = 0.0;
    float lShift = 0.0;

    for (int i = 0; i < 8; i++) {
      float d = abs(hsl.x - centers[i]);
      d = min(d, 1.0 - d);
      float w = smoothstep(widths[i], 0.0, d);
      hShift += w * u_hsl[i].x * 0.0009;
      sShift += w * u_hsl[i].y * 0.01;
      lShift += w * u_hsl[i].z * 0.0035;
    }

    hsl.x = fract(hsl.x + hShift);
    if (sShift >= 0.0) {
      hsl.y = clamp(hsl.y + sShift * (1.0 - hsl.y) * 0.85, 0.0, 1.0);
    } else {
      hsl.y = clamp(hsl.y * (1.0 + sShift), 0.0, 1.0);
    }
    hsl.z = clamp(hsl.z + lShift * hsl.y, 0.0, 1.0);
    srgb = hsl2rgb(hsl);
  }

  // 11. Vibrance & Saturation
  if (abs(u_vibrance) > 0.01) {
    float maxC = max(max(srgb.r, srgb.g), srgb.b);
    float minC = min(min(srgb.r, srgb.g), srgb.b);
    float sat = maxC - minC;
    float vibAmt = u_vibrance * 0.01 * (1.0 - sat);
    float gray = luminance(srgb);
    srgb = mix(vec3(gray), srgb, 1.0 + vibAmt);
  }
  if (abs(u_saturation) > 0.01) {
    float gray = luminance(srgb);
    srgb = mix(vec3(gray), srgb, 1.0 + u_saturation * 0.01);
  }

  // 12. Color Grading (Split Toning)
  if (u_shadowSat > 0.01 || u_highlightSat > 0.01) {
    float l = luminance(srgb);
    float bal = u_gradingBalance * 0.0035;
    float sWeight = pow(clamp(1.0 - l + bal, 0.0, 1.0), 1.6) * (u_shadowSat * 0.0035);
    float hWeight = pow(clamp(l - bal, 0.0, 1.0), 1.6) * (u_highlightSat * 0.0035);

    vec3 sTint = hsl2rgb(vec3(u_shadowHue / 360.0, 0.85, 0.5));
    vec3 hTint = hsl2rgb(vec3(u_highlightHue / 360.0, 0.85, 0.5));

    srgb = mix(srgb, srgb * (0.65 + 0.7 * sTint), sWeight);
    srgb = mix(srgb, srgb + (hTint - 0.5) * 0.65, hWeight);
  }

  // 13. Vignette
  if (abs(u_vignetteAmount) > 0.01) {
    vec2 distVec = (v_texCoord - 0.5) * vec2(1.0, 1.0);
    float dist = length(distVec) * 1.4142;
    float mid = u_vignetteMidpoint * 0.01;
    float feather = max(u_vignetteFeather * 0.008, 0.05);
    float vig = smoothstep(mid - feather * 0.5, mid + feather * 0.85, dist);
    float amt = u_vignetteAmount * 0.01;
    if (amt < 0.0) {
      srgb *= mix(1.0, 1.0 + amt * 0.88, vig);
    } else {
      srgb = mix(srgb, vec3(1.0), vig * amt * 0.75);
    }
  }

  // 14. Film Grain
  if (u_grainAmount > 0.01) {
    float scale = mix(1.0, 0.25, u_grainSize * 0.01);
    vec2 grainCoord = floor(v_texCoord * u_resolution * scale);
    float n = (hash12(grainCoord) - 0.5) * 2.0;
    float l = luminance(srgb);
    float midMask = 1.0 - abs(l * 2.0 - 1.0) * 0.5;
    srgb += n * (u_grainAmount * 0.0018) * midMask;
  }

  srgb = clamp(srgb, 0.0, 1.0);

  // 15. Clipping Indicators
  if (u_showClipping > 0.5) {
    if (srgb.r >= 0.996 && srgb.g >= 0.996 && srgb.b >= 0.996) {
      srgb = vec3(1.0, 0.12, 0.12);
    } else if (srgb.r <= 0.004 && srgb.g <= 0.004 && srgb.b <= 0.004) {
      srgb = vec3(0.12, 0.45, 1.0);
    }
  }

  outColor = vec4(srgb, texel.a);
}
`;

const HSL_KEYS: HslBandKey[] = [
  'red',
  'orange',
  'yellow',
  'green',
  'aqua',
  'blue',
  'purple',
  'magenta',
];

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Failed to create shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader compile error: ${info}`);
  }
  return shader;
}

function createProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  if (!prog) throw new Error('Failed to create program');
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(prog);
    throw new Error(`Program link error: ${info}`);
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return prog;
}

export class LuminaEngine {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private vao: WebGLVertexArrayObject;
  private imageTexture: WebGLTexture | null = null;
  private curveTexture: WebGLTexture;
  private imageWidth = 1;
  private imageHeight = 1;

  // Offscreen FBO for fast 256x256 histogram sampling
  private histFbo: WebGLFramebuffer;
  private histTex: WebGLTexture;
  private histBuffer = new Uint8Array(256 * 256 * 4);

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', {
      preserveDrawingBuffer: true,
      premultipliedAlpha: false,
      antialias: false,
    });
    if (!gl) {
      throw new Error('WebGL2 is required for LuminaLab.');
    }
    this.gl = gl;
    this.program = createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER);

    // Fullscreen quad
    const vao = gl.createVertexArray();
    if (!vao) throw new Error('Failed to create VAO');
    this.vao = vao;
    gl.bindVertexArray(vao);

    const quadData = new Float32Array([
      -1, -1, 0, 1,
       1, -1, 1, 1,
      -1,  1, 0, 0,
       1,  1, 1, 0,
    ]);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, quadData, gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(this.program, 'a_position');
    const texLoc = gl.getAttribLocation(this.program, 'a_texCoord');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(texLoc);
    gl.vertexAttribPointer(texLoc, 2, gl.FLOAT, false, 16, 8);

    // Curve LUT texture (256x1)
    const curveTex = gl.createTexture();
    if (!curveTex) throw new Error('Failed to create curve texture');
    this.curveTexture = curveTex;
    gl.bindTexture(gl.TEXTURE_2D, curveTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    // Histogram 256x256 FBO
    const histTex = gl.createTexture();
    const histFbo = gl.createFramebuffer();
    if (!histTex || !histFbo) throw new Error('Failed to create histogram FBO');
    this.histTex = histTex;
    this.histFbo = histFbo;
    gl.bindTexture(gl.TEXTURE_2D, histTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, histFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, histTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  public setImage(img: HTMLImageElement | HTMLCanvasElement) {
    const gl = this.gl;
    if (this.imageTexture) {
      gl.deleteTexture(this.imageTexture);
    }
    const tex = gl.createTexture();
    if (!tex) throw new Error('Failed to create image texture');
    this.imageTexture = tex;

    const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    const w = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
    const h = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
    this.imageWidth = Math.min(w, maxTex);
    this.imageHeight = Math.min(h, maxTex);

    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
  }

  public getOutputDimensions(settings: EditSettings, applyCrop: boolean): { width: number; height: number } {
    const isRotated90 = settings.rotate90 % 2 === 1;
    const baseW = isRotated90 ? this.imageHeight : this.imageWidth;
    const baseH = isRotated90 ? this.imageWidth : this.imageHeight;
    if (!applyCrop) return { width: baseW, height: baseH };
    return {
      width: Math.max(1, Math.round(baseW * settings.crop.w)),
      height: Math.max(1, Math.round(baseH * settings.crop.h)),
    };
  }

  private bindUniforms(
    settings: EditSettings,
    width: number,
    height: number,
    options: { applyCrop: boolean; splitX: number; showClipping: boolean }
  ) {
    const gl = this.gl;
    gl.useProgram(this.program);

    // Upload curve LUT
    const lutData = buildCurveLutTexture(
      settings.curveRgb,
      settings.curveRed,
      settings.curveGreen,
      settings.curveBlue
    );
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.curveTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, lutData);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.imageTexture);

    const set1i = (name: string, v: number) => gl.uniform1i(gl.getUniformLocation(this.program, name), v);
    const set1f = (name: string, v: number) => gl.uniform1f(gl.getUniformLocation(this.program, name), v);
    const set2f = (name: string, x: number, y: number) => gl.uniform2f(gl.getUniformLocation(this.program, name), x, y);
    const set4f = (name: string, x: number, y: number, z: number, w: number) =>
      gl.uniform4f(gl.getUniformLocation(this.program, name), x, y, z, w);

    set1i('u_image', 0);
    set1i('u_curveLut', 1);
    set2f('u_texelSize', 1 / this.imageWidth, 1 / this.imageHeight);
    set2f('u_resolution', width, height);

    set1f('u_exposure', settings.exposure);
    set1f('u_contrast', settings.contrast);
    set1f('u_highlights', settings.highlights);
    set1f('u_shadows', settings.shadows);
    set1f('u_whites', settings.whites);
    set1f('u_blacks', settings.blacks);

    set1f('u_temperature', settings.temperature);
    set1f('u_tint', settings.tint);
    set1f('u_vibrance', settings.vibrance);
    set1f('u_saturation', settings.saturation);

    set1f('u_clarity', settings.clarity);
    set1f('u_dehaze', settings.dehaze);
    set1f('u_sharpen', settings.sharpen);

    const hslFlat = new Float32Array(24);
    HSL_KEYS.forEach((k, i) => {
      hslFlat[i * 3 + 0] = settings.hsl[k].hue;
      hslFlat[i * 3 + 1] = settings.hsl[k].sat;
      hslFlat[i * 3 + 2] = settings.hsl[k].lum;
    });
    gl.uniform3fv(gl.getUniformLocation(this.program, 'u_hsl'), hslFlat);

    set1f('u_shadowHue', settings.shadowHue);
    set1f('u_shadowSat', settings.shadowSat);
    set1f('u_highlightHue', settings.highlightHue);
    set1f('u_highlightSat', settings.highlightSat);
    set1f('u_gradingBalance', settings.gradingBalance);

    set1f('u_vignetteAmount', settings.vignetteAmount);
    set1f('u_vignetteMidpoint', settings.vignetteMidpoint);
    set1f('u_vignetteFeather', settings.vignetteFeather);
    set1f('u_grainAmount', settings.grainAmount);
    set1f('u_grainSize', settings.grainSize);

    set4f('u_crop', settings.crop.x, settings.crop.y, settings.crop.w, settings.crop.h);
    set1f('u_straightenRad', (settings.straighten * Math.PI) / 180);
    set1f('u_rotate90', settings.rotate90);
    set2f('u_flip', settings.flipH ? -1 : 1, settings.flipV ? -1 : 1);
    set1f('u_aspect', this.imageWidth / Math.max(1, this.imageHeight));
    set1f('u_applyCrop', options.applyCrop ? 1.0 : 0.0);

    set1f('u_splitX', options.splitX);
    set1f('u_showClipping', options.showClipping ? 1.0 : 0.0);
  }

  public render(
    settings: EditSettings,
    options: { applyCrop: boolean; splitX: number; showClipping: boolean; maxPreviewDim?: number }
  ) {
    if (!this.imageTexture) return;
    const gl = this.gl;
    const dims = this.getOutputDimensions(settings, options.applyCrop);
    let w = dims.width;
    let h = dims.height;

    if (options.maxPreviewDim && (w > options.maxPreviewDim || h > options.maxPreviewDim)) {
      const scale = options.maxPreviewDim / Math.max(w, h);
      w = Math.max(1, Math.round(w * scale));
      h = Math.max(1, Math.round(h * scale));
    }

    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    this.bindUniforms(settings, w, h, options);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  public computeHistogram(settings: EditSettings, applyCrop: boolean): HistogramData {
    const r = new Uint32Array(256);
    const g = new Uint32Array(256);
    const b = new Uint32Array(256);
    const luma = new Uint32Array(256);

    if (!this.imageTexture) {
      return { r, g, b, luma, maxCount: 1, shadowClipped: false, highlightClipped: false };
    }

    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.histFbo);
    gl.viewport(0, 0, 256, 256);
    this.bindUniforms(settings, 256, 256, {
      applyCrop,
      splitX: -1,
      showClipping: false,
    });
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.readPixels(0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, this.histBuffer);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    let maxCount = 1;
    let shadowClipCount = 0;
    let highlightClipCount = 0;
    const totalPixels = 256 * 256;

    for (let i = 0; i < totalPixels; i++) {
      const idx = i * 4;
      const rv = this.histBuffer[idx];
      const gv = this.histBuffer[idx + 1];
      const bv = this.histBuffer[idx + 2];
      const lv = Math.min(255, Math.round(0.2126 * rv + 0.7152 * gv + 0.0722 * bv));

      r[rv]++;
      g[gv]++;
      b[bv]++;
      luma[lv]++;

      if (rv <= 1 && gv <= 1 && bv <= 1) shadowClipCount++;
      if (rv >= 254 && gv >= 254 && bv >= 254) highlightClipCount++;
    }

    // Ignore extreme 0 and 255 spikes when scaling histogram height so midtones remain readable
    for (let i = 2; i < 254; i++) {
      if (r[i] > maxCount) maxCount = r[i];
      if (g[i] > maxCount) maxCount = g[i];
      if (b[i] > maxCount) maxCount = b[i];
      if (luma[i] > maxCount) maxCount = luma[i];
    }

    return {
      r,
      g,
      b,
      luma,
      maxCount,
      shadowClipped: shadowClipCount > totalPixels * 0.002,
      highlightClipped: highlightClipCount > totalPixels * 0.002,
    };
  }

  public async exportBlob(
    img: HTMLImageElement,
    settings: EditSettings,
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp',
    quality: number
  ): Promise<Blob> {
    const offscreen = document.createElement('canvas');
    const tempEngine = new LuminaEngine(offscreen);
    tempEngine.setImage(img);
    tempEngine.render(settings, {
      applyCrop: true,
      splitX: -1,
      showClipping: false,
    });

    return new Promise((resolve, reject) => {
      offscreen.toBlob(
        (blob) => {
          tempEngine.dispose();
          if (blob) resolve(blob);
          else reject(new Error('Failed to export image'));
        },
        mimeType,
        quality
      );
    });
  }

  public dispose() {
    const gl = this.gl;
    if (this.imageTexture) gl.deleteTexture(this.imageTexture);
    gl.deleteTexture(this.curveTexture);
    gl.deleteTexture(this.histTex);
    gl.deleteFramebuffer(this.histFbo);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
  }
}
