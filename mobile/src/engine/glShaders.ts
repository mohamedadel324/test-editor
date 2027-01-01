export const MOBILE_VERTEX_SHADER = `
attribute vec2 a_position;
attribute vec2 a_texCoord;
varying vec2 v_texCoord;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
  v_texCoord = a_texCoord;
}
`;

export const MOBILE_FRAGMENT_SHADER = `
precision mediump float;

uniform sampler2D u_image;
uniform sampler2D u_curveLut;

uniform vec2 u_texelSize;
uniform vec2 u_resolution;

uniform float u_exposure;
uniform float u_contrast;
uniform float u_highlights;
uniform float u_shadows;
uniform float u_whites;
uniform float u_blacks;

uniform float u_temperature;
uniform float u_tint;
uniform float u_vibrance;
uniform float u_saturation;

uniform float u_clarity;
uniform float u_dehaze;
uniform float u_sharpen;
uniform float u_fade;

uniform vec3 u_hsl0;
uniform vec3 u_hsl1;
uniform vec3 u_hsl2;
uniform vec3 u_hsl3;
uniform vec3 u_hsl4;
uniform vec3 u_hsl5;
uniform vec3 u_hsl6;
uniform vec3 u_hsl7;

uniform float u_shadowHue;
uniform float u_shadowSat;
uniform float u_highlightHue;
uniform float u_highlightSat;
uniform float u_gradingBalance;

uniform float u_vignetteAmount;
uniform float u_vignetteMidpoint;
uniform float u_vignetteFeather;
uniform float u_grainAmount;
uniform float u_grainSize;

uniform vec4 u_crop;
uniform float u_straightenRad;
uniform float u_rotate90;
uniform vec2 u_flip;
uniform float u_aspect;
uniform float u_applyCrop;

uniform float u_splitX;

varying vec2 v_texCoord;

vec3 srgbToLinear(vec3 c) {
  vec3 safe = max(c, vec3(0.0));
  return mix(safe / 12.92, pow((safe + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), safe));
}

vec3 linearToSrgb(vec3 c) {
  vec3 clamped = clamp(c, 0.0, 1.0);
  return mix(clamped * 12.92, 1.055 * pow(clamped, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), clamped));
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
    s = l > 0.5 ? d / max(2.0 - maxC - minC, 0.0001) : d / max(maxC + minC, 0.0001);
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
  p -= 0.5;
  p *= u_flip;
  if (u_rotate90 > 0.5 && u_rotate90 < 1.5) {
    p = vec2(-p.y, p.x);
  } else if (u_rotate90 >= 1.5 && u_rotate90 < 2.5) {
    p = vec2(-p.x, -p.y);
  } else if (u_rotate90 >= 2.5) {
    p = vec2(p.y, -p.x);
  }

  if (abs(u_straightenRad) > 0.0001) {
    float c = cos(u_straightenRad);
    float s = sin(u_straightenRad);
    p.x *= u_aspect;
    p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
    p.x /= u_aspect;
  }
  return p + 0.5;
}

void applyHslBand(float h, float center, float width, vec3 adj, inout float hShift, inout float sShift, inout float lShift) {
  float d = abs(h - center);
  d = min(d, 1.0 - d);
  float w = smoothstep(width, 0.0, d);
  hShift += w * adj.x * 0.0009;
  sShift += w * adj.y * 0.01;
  lShift += w * adj.z * 0.0035;
}

void main() {
  vec2 uv = transformUV(v_texCoord);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    gl_FragColor = vec4(0.043, 0.043, 0.051, 1.0);
    return;
  }

  vec4 texel = texture2D(u_image, uv);
  vec3 origRgb = texel.rgb;

  if (u_splitX >= 0.0 && v_texCoord.x < u_splitX) {
    gl_FragColor = vec4(origRgb, texel.a);
    return;
  }

  vec3 col = srgbToLinear(origRgb);

  float temp = u_temperature * 0.0055;
  float tint = u_tint * 0.0045;
  vec3 wbMult = max(vec3(
    1.0 + temp + tint * 0.35,
    1.0 - tint * 0.65,
    1.0 - temp + tint * 0.35
  ), vec3(0.15));
  float expMult = pow(2.0, u_exposure);
  col *= wbMult * expMult;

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

  if (abs(u_clarity) > 0.01 || u_sharpen > 0.01) {
    vec2 step1 = u_texelSize * 1.5;
    vec2 step2 = u_texelSize * 4.5;
    vec3 blurFine = (
      srgbToLinear(texture2D(u_image, clamp(uv + vec2(step1.x, 0.0), 0.0, 1.0)).rgb) +
      srgbToLinear(texture2D(u_image, clamp(uv - vec2(step1.x, 0.0), 0.0, 1.0)).rgb) +
      srgbToLinear(texture2D(u_image, clamp(uv + vec2(0.0, step1.y), 0.0, 1.0)).rgb) +
      srgbToLinear(texture2D(u_image, clamp(uv - vec2(0.0, step1.y), 0.0, 1.0)).rgb)
    ) * 0.25 * wbMult * expMult;

    if (u_sharpen > 0.01) {
      col += (col - blurFine) * (u_sharpen * 0.012);
    }
    if (abs(u_clarity) > 0.01) {
      vec3 blurWide = (
        srgbToLinear(texture2D(u_image, clamp(uv + vec2(step2.x, step2.y), 0.0, 1.0)).rgb) +
        srgbToLinear(texture2D(u_image, clamp(uv + vec2(-step2.x, step2.y), 0.0, 1.0)).rgb) +
        srgbToLinear(texture2D(u_image, clamp(uv + vec2(step2.x, -step2.y), 0.0, 1.0)).rgb) +
        srgbToLinear(texture2D(u_image, clamp(uv + vec2(-step2.x, -step2.y), 0.0, 1.0)).rgb)
      ) * 0.25 * wbMult * expMult;
      float l = luminance(col);
      float midMask = 1.0 - abs(clamp(l, 0.0, 1.0) * 2.0 - 1.0);
      col += (col - blurWide) * (u_clarity * 0.008) * (0.4 + 0.6 * midMask);
    }
    col = max(col, vec3(0.0));
  }

  col = col / (1.0 + max(col - 1.0, 0.0) * 0.12);
  vec3 srgb = linearToSrgb(col);

  float luma = luminance(srgb);
  float shadowMask = pow(max(1.0 - clamp(luma, 0.0, 1.0), 0.0), 1.8);
  float highlightMask = pow(max(clamp(luma, 0.0, 1.0), 0.0), 1.8);

  if (abs(u_shadows) > 0.01) srgb += (u_shadows * 0.0065) * shadowMask * (1.0 - srgb);
  if (abs(u_highlights) > 0.01) srgb += (u_highlights * 0.0065) * highlightMask * srgb;

  float blackPt = -u_blacks * 0.0018;
  float whitePt = 1.0 - u_whites * 0.0018;
  srgb = (srgb - blackPt) / max(whitePt - blackPt, 0.05);

  if (abs(u_contrast) > 0.01) {
    float c = u_contrast * 0.01;
    float factor = (c >= 0.0) ? (1.0 + c * 1.15) : (1.0 / (1.0 - c * 1.15));
    srgb = (srgb - 0.5) * factor + 0.5;
  }

  if (u_fade > 0.01) {
    float lift = u_fade * 0.0018;
    srgb = mix(vec3(lift), vec3(1.0), srgb);
  }

  srgb = clamp(srgb, 0.0, 1.0);

  float rC = texture2D(u_curveLut, vec2(srgb.r, 0.5)).r;
  float gC = texture2D(u_curveLut, vec2(srgb.g, 0.5)).g;
  float bC = texture2D(u_curveLut, vec2(srgb.b, 0.5)).b;
  srgb = vec3(
    texture2D(u_curveLut, vec2(rC, 0.5)).a,
    texture2D(u_curveLut, vec2(gC, 0.5)).a,
    texture2D(u_curveLut, vec2(bC, 0.5)).a
  );

  vec3 hsl = rgb2hsl(srgb);
  if (hsl.y > 0.002) {
    float hShift = 0.0;
    float sShift = 0.0;
    float lShift = 0.0;
    applyHslBand(hsl.x, 0.0,    0.095, u_hsl0, hShift, sShift, lShift);
    applyHslBand(hsl.x, 0.0833, 0.085, u_hsl1, hShift, sShift, lShift);
    applyHslBand(hsl.x, 0.1667, 0.11,  u_hsl2, hShift, sShift, lShift);
    applyHslBand(hsl.x, 0.3333, 0.16,  u_hsl3, hShift, sShift, lShift);
    applyHslBand(hsl.x, 0.50,   0.16,  u_hsl4, hShift, sShift, lShift);
    applyHslBand(hsl.x, 0.6667, 0.14,  u_hsl5, hShift, sShift, lShift);
    applyHslBand(hsl.x, 0.7639, 0.11,  u_hsl6, hShift, sShift, lShift);
    applyHslBand(hsl.x, 0.875,  0.12,  u_hsl7, hShift, sShift, lShift);

    hsl.x = fract(hsl.x + hShift);
    hsl.y = sShift >= 0.0
      ? clamp(hsl.y + sShift * (1.0 - hsl.y) * 0.85, 0.0, 1.0)
      : clamp(hsl.y * (1.0 + sShift), 0.0, 1.0);
    hsl.z = clamp(hsl.z + lShift * hsl.y, 0.0, 1.0);
    srgb = hsl2rgb(hsl);
  }

  if (abs(u_vibrance) > 0.01) {
    float sat = max(max(srgb.r, srgb.g), srgb.b) - min(min(srgb.r, srgb.g), srgb.b);
    float vibAmt = u_vibrance * 0.01 * (1.0 - sat);
    srgb = mix(vec3(luminance(srgb)), srgb, 1.0 + vibAmt);
  }
  if (abs(u_saturation) > 0.01) {
    srgb = mix(vec3(luminance(srgb)), srgb, 1.0 + u_saturation * 0.01);
  }

  if (u_shadowSat > 0.01 || u_highlightSat > 0.01) {
    float l = luminance(srgb);
    float bal = u_gradingBalance * 0.0035;
    float sWeight = pow(max(clamp(1.0 - l + bal, 0.0, 1.0), 0.0), 1.6) * (u_shadowSat * 0.0035);
    float hWeight = pow(max(clamp(l - bal, 0.0, 1.0), 0.0), 1.6) * (u_highlightSat * 0.0035);
    vec3 sTint = hsl2rgb(vec3(u_shadowHue / 360.0, 0.85, 0.5));
    vec3 hTint = hsl2rgb(vec3(u_highlightHue / 360.0, 0.85, 0.5));
    srgb = mix(srgb, srgb * (0.65 + 0.7 * sTint), sWeight);
    srgb = mix(srgb, srgb + (hTint - 0.5) * 0.65, hWeight);
  }

  if (abs(u_vignetteAmount) > 0.01) {
    float dist = length(v_texCoord - 0.5) * 1.4142;
    float mid = u_vignetteMidpoint * 0.01;
    float feather = max(u_vignetteFeather * 0.008, 0.05);
    float vig = smoothstep(mid - feather * 0.5, mid + feather * 0.85, dist);
    float amt = u_vignetteAmount * 0.01;
    if (amt < 0.0) srgb *= mix(1.0, 1.0 + amt * 0.88, vig);
    else srgb = mix(srgb, vec3(1.0), vig * amt * 0.75);
  }

  if (u_grainAmount > 0.01) {
    float scale = mix(1.0, 0.25, u_grainSize * 0.01);
    vec2 grainCoord = floor(v_texCoord * u_resolution * scale);
    float n = (hash12(grainCoord) - 0.5) * 2.0;
    float midMask = 1.0 - abs(luminance(srgb) * 2.0 - 1.0) * 0.5;
    srgb += n * (u_grainAmount * 0.0018) * midMask;
  }

  gl_FragColor = vec4(clamp(srgb, 0.0, 1.0), texel.a);
}
`;
