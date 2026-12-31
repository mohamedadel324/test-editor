import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View, PanResponder } from 'react-native';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { MOBILE_FRAGMENT_SHADER, MOBILE_VERTEX_SHADER } from '../engine/glShaders';
import { createDefaultSettings, type EditSettings, type HistogramData, type HslBandKey } from '../types/editor';
import { buildCurveLutTexture } from '../utils/spline';

export interface GLPhotoCanvasHandle {
  captureSnapshot: (format: 'jpeg' | 'png', quality: number) => Promise<string | Blob | null>;
}

interface GLPhotoCanvasProps {
  imageUri: string | null;
  imageWidth: number;
  imageHeight: number;
  settings: EditSettings;
  compareSplit: boolean;
  onHistogramUpdate?: (hist: HistogramData) => void;
}

const HSL_KEYS: HslBandKey[] = [
  'red', 'orange', 'yellow', 'green', 'aqua', 'blue', 'purple', 'magenta',
];

function compileShader(gl: ExpoWebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) || 'Shader error');
  }
  return s;
}

export const GLPhotoCanvas = forwardRef<GLPhotoCanvasHandle, GLPhotoCanvasProps>(
  ({ imageUri, imageWidth, imageHeight, settings, compareSplit, onHistogramUpdate }, ref) => {
    const glRef = useRef<ExpoWebGLRenderingContext | null>(null);
    const programRef = useRef<WebGLProgram | null>(null);
    const imageTexRef = useRef<WebGLTexture | null>(null);
    const curveTexRef = useRef<WebGLTexture | null>(null);
    const histFboRef = useRef<WebGLFramebuffer | null>(null);
    const vaoRef = useRef<WebGLVertexArrayObject | null>(null);
    const histTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [holdingOriginal, setHoldingOriginal] = useState(false);
    const [splitX, setSplitX] = useState(0.5);
    const [canvasLayout, setCanvasLayout] = useState({ width: 320, height: 400 });

    useImperativeHandle(ref, () => ({
      async captureSnapshot(format, quality) {
        if (!glRef.current) return null;
        const result = await GLView.takeSnapshotAsync(glRef.current, {
          format,
          compress: quality,
        });
        return result.uri ?? null;
      },
    }));

    const splitPanResponder = useRef(
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderMove: (_, gesture) => {
          setSplitX((prev) => {
            const delta = gesture.dx / Math.max(1, canvasLayout.width);
            return Math.max(0.05, Math.min(0.95, prev + delta * 0.12));
          });
        },
      })
    ).current;

    const loadTextureFromUri = async (gl: ExpoWebGLRenderingContext, uri: string | null) => {
      if (imageTexRef.current) {
        gl.deleteTexture(imageTexRef.current);
      }
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      if (!uri) {
        // Rich procedural gradient sample so the app looks great immediately on first launch
        const w = 256;
        const h = 256;
        const data = new Uint8Array(w * h * 4);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const nx = x / w;
            const ny = y / h;
            const sun = Math.max(0, 1 - Math.hypot(nx - 0.62, ny - 0.42) * 2.2);
            const isMountain = ny > 0.56 + Math.sin(nx * 8) * 0.06;
            const isLake = ny > 0.72;
            if (isLake) {
              data[idx] = Math.round(35 + sun * 180);
              data[idx + 1] = Math.round(45 + sun * 110);
              data[idx + 2] = Math.round(80 + (1 - ny) * 60);
            } else if (isMountain) {
              data[idx] = Math.round(28 + sun * 30);
              data[idx + 1] = Math.round(26 + sun * 20);
              data[idx + 2] = Math.round(48);
            } else {
              data[idx] = Math.round(30 + ny * 180 + sun * 45);
              data[idx + 1] = Math.round(55 + ny * 90 + sun * 70);
              data[idx + 2] = Math.round(115 + (1 - ny) * 90);
            }
            data[idx + 3] = 255;
          }
        }
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      } else if (Platform.OS === 'web') {
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img as any);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = uri;
        });
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, {
          localUri: uri,
        } as any);
      }
      imageTexRef.current = tex;
    };

    const drawScene = () => {
      const gl = glRef.current;
      const prog = programRef.current;
      if (!gl || !prog || !imageTexRef.current || !curveTexRef.current) return;

      const s = holdingOriginal ? createDefaultSettings() : settings;
      const w = gl.drawingBufferWidth;
      const h = gl.drawingBufferHeight;

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.useProgram(prog);

      const lutData = buildCurveLutTexture(s.curveRgb, s.curveRed, s.curveGreen, s.curveBlue);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, curveTexRef.current);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, lutData);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, imageTexRef.current);

      const set1i = (n: string, v: number) => gl.uniform1i(gl.getUniformLocation(prog, n), v);
      const set1f = (n: string, v: number) => gl.uniform1f(gl.getUniformLocation(prog, n), v);
      const set2f = (n: string, x: number, y: number) => gl.uniform2f(gl.getUniformLocation(prog, n), x, y);
      const set4f = (n: string, x: number, y: number, z: number, k: number) =>
        gl.uniform4f(gl.getUniformLocation(prog, n), x, y, z, k);

      set1i('u_image', 0);
      set1i('u_curveLut', 1);
      set2f('u_texelSize', 1 / Math.max(1, imageWidth), 1 / Math.max(1, imageHeight));
      set2f('u_resolution', w, h);

      set1f('u_exposure', s.exposure);
      set1f('u_contrast', s.contrast);
      set1f('u_highlights', s.highlights);
      set1f('u_shadows', s.shadows);
      set1f('u_whites', s.whites);
      set1f('u_blacks', s.blacks);

      set1f('u_temperature', s.temperature);
      set1f('u_tint', s.tint);
      set1f('u_vibrance', s.vibrance);
      set1f('u_saturation', s.saturation);

      set1f('u_clarity', s.clarity);
      set1f('u_dehaze', s.dehaze);
      set1f('u_sharpen', s.sharpen);
      set1f('u_fade', s.fade);

      const hslFlat = new Float32Array(24);
      HSL_KEYS.forEach((k, i) => {
        hslFlat[i * 3 + 0] = s.hsl[k].hue;
        hslFlat[i * 3 + 1] = s.hsl[k].sat;
        hslFlat[i * 3 + 2] = s.hsl[k].lum;
      });
      gl.uniform3fv(gl.getUniformLocation(prog, 'u_hsl'), hslFlat);

      set1f('u_shadowHue', s.shadowHue);
      set1f('u_shadowSat', s.shadowSat);
      set1f('u_highlightHue', s.highlightHue);
      set1f('u_highlightSat', s.highlightSat);
      set1f('u_gradingBalance', s.gradingBalance);

      set1f('u_vignetteAmount', s.vignetteAmount);
      set1f('u_vignetteMidpoint', s.vignetteMidpoint);
      set1f('u_vignetteFeather', s.vignetteFeather);
      set1f('u_grainAmount', s.grainAmount);
      set1f('u_grainSize', s.grainSize);

      set4f('u_crop', s.crop.x, s.crop.y, s.crop.w, s.crop.h);
      set1f('u_straightenRad', (s.straighten * Math.PI) / 180);
      set1f('u_rotate90', s.rotate90);
      set2f('u_flip', s.flipH ? -1 : 1, s.flipV ? -1 : 1);
      set1f('u_aspect', imageWidth / Math.max(1, imageHeight));
      set1f('u_applyCrop', 1.0);
      set1f('u_splitX', compareSplit && !holdingOriginal ? splitX : -1.0);

      gl.bindVertexArray(vaoRef.current);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.endFrameEXP();

      // Throttled 64x64 histogram update
      if (onHistogramUpdate && histFboRef.current) {
        if (histTimerRef.current) clearTimeout(histTimerRef.current);
        histTimerRef.current = setTimeout(() => {
          const g = glRef.current;
          if (!g || !histFboRef.current) return;
          g.bindFramebuffer(g.FRAMEBUFFER, histFboRef.current);
          g.viewport(0, 0, 64, 64);
          set2f('u_resolution', 64, 64);
          set1f('u_splitX', -1.0);
          g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
          const buf = new Uint8Array(64 * 64 * 4);
          g.readPixels(0, 0, 64, 64, g.RGBA, g.UNSIGNED_BYTE, buf);
          g.bindFramebuffer(g.FRAMEBUFFER, null);

          const r = new Array(64).fill(0);
          const gr = new Array(64).fill(0);
          const b = new Array(64).fill(0);
          const luma = new Array(64).fill(0);
          let maxCount = 1;
          for (let i = 0; i < 64 * 64; i++) {
            const idx = i * 4;
            const rb = buf[idx] >> 2;
            const gb = buf[idx + 1] >> 2;
            const bb = buf[idx + 2] >> 2;
            const lb = Math.min(63, Math.round((0.2126 * buf[idx] + 0.7152 * buf[idx + 1] + 0.0722 * buf[idx + 2]) / 4));
            r[rb]++;
            gr[gb]++;
            b[bb]++;
            luma[lb]++;
          }
          for (let i = 1; i < 63; i++) {
            maxCount = Math.max(maxCount, r[i], gr[i], b[i], luma[i]);
          }
          onHistogramUpdate({ r, g: gr, b, luma, maxCount });
        }, 80);
      }
    };

    const onContextCreate = async (gl: ExpoWebGLRenderingContext) => {
      glRef.current = gl;
      const vs = compileShader(gl, gl.VERTEX_SHADER, MOBILE_VERTEX_SHADER);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, MOBILE_FRAGMENT_SHADER);
      const prog = gl.createProgram()!;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      programRef.current = prog;

      const vao = gl.createVertexArray()!;
      vaoRef.current = vao;
      gl.bindVertexArray(vao);
      const quad = new Float32Array([-1, -1, 0, 1, 1, -1, 1, 1, -1, 1, 0, 0, 1, 1, 1, 0]);
      const buf = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

      const pLoc = gl.getAttribLocation(prog, 'a_position');
      const tLoc = gl.getAttribLocation(prog, 'a_texCoord');
      gl.enableVertexAttribArray(pLoc);
      gl.vertexAttribPointer(pLoc, 2, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(tLoc);
      gl.vertexAttribPointer(tLoc, 2, gl.FLOAT, false, 16, 8);

      const curveTex = gl.createTexture()!;
      curveTexRef.current = curveTex;
      gl.bindTexture(gl.TEXTURE_2D, curveTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      // 64x64 Histogram FBO
      const hTex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, hTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      const fbo = gl.createFramebuffer()!;
      histFboRef.current = fbo;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, hTex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);

      await loadTextureFromUri(gl, imageUri);
      drawScene();
    };

    useEffect(() => {
      if (!glRef.current) return;
      loadTextureFromUri(glRef.current, imageUri).then(drawScene);
    }, [imageUri]);

    useEffect(() => {
      drawScene();
    }, [settings, compareSplit, splitX, holdingOriginal]);

    const aspect =
      settings.rotate90 % 2 === 1
        ? (imageHeight * settings.crop.h) / Math.max(1, imageWidth * settings.crop.w)
        : (imageWidth * settings.crop.w) / Math.max(1, imageHeight * settings.crop.h);

    return (
      <View
        style={styles.wrapper}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setCanvasLayout({ width, height });
        }}
        onTouchStart={() => !compareSplit && setHoldingOriginal(true)}
        onTouchEnd={() => setHoldingOriginal(false)}
        onTouchCancel={() => setHoldingOriginal(false)}
      >
        <View style={[styles.glContainer, { aspectRatio: Math.max(0.35, Math.min(2.5, aspect)) }]}>
          <GLView style={styles.glView} onContextCreate={onContextCreate} />

          {holdingOriginal && (
            <View style={styles.originalBadge}>
              <Text style={styles.originalBadgeText}>ORIGINAL</Text>
            </View>
          )}

          {compareSplit && !holdingOriginal && (
            <View
              {...splitPanResponder.panHandlers}
              style={[styles.splitLine, { left: `${splitX * 100}%` }]}
            >
              <View style={styles.splitKnob}>
                <Text style={styles.splitKnobText}>◀ ▶</Text>
              </View>
            </View>
          )}
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  glContainer: {
    maxWidth: '100%',
    maxHeight: '100%',
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#121216',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.65,
    shadowRadius: 24,
    elevation: 12,
  },
  glView: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  originalBadge: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    backgroundColor: 'rgba(11, 11, 13, 0.78)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  originalBadgeText: {
    color: '#FBBF24',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  splitLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  splitKnob: {
    position: 'absolute',
    top: '48%',
    left: -16,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#141418',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splitKnobText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
  },
});
