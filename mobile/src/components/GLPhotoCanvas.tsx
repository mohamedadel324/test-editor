import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Image, Platform, StyleSheet, Text, View, PanResponder } from 'react-native';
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

function compileShader(gl: ExpoWebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn('Shader compile error:', gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export const GLPhotoCanvas = forwardRef<GLPhotoCanvasHandle, GLPhotoCanvasProps>(
  ({ imageUri, imageWidth, imageHeight, settings, compareSplit, onHistogramUpdate }, ref) => {
    const glRef = useRef<ExpoWebGLRenderingContext | null>(null);
    const programRef = useRef<WebGLProgram | null>(null);
    const quadBufRef = useRef<WebGLBuffer | null>(null);
    const imageTexRef = useRef<WebGLTexture | null>(null);
    const curveTexRef = useRef<WebGLTexture | null>(null);
    const histFboRef = useRef<WebGLFramebuffer | null>(null);
    const readyRef = useRef(false);

    const [glError, setGlError] = useState<string | null>(null);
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
      try {
        if (imageTexRef.current) {
          gl.deleteTexture(imageTexRef.current);
          imageTexRef.current = null;
        }
        const tex = gl.createTexture();
        if (!tex) return;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

        if (!uri) {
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
            const img = new window.Image();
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
      } catch (e: any) {
        console.warn('Texture load failed:', e?.message);
      }
    };

    const drawScene = () => {
      if (!readyRef.current) return;
      const gl = glRef.current;
      const prog = programRef.current;
      const buf = quadBufRef.current;
      if (!gl || !prog || !buf || !imageTexRef.current || !curveTexRef.current) return;

      try {
        const s = holdingOriginal ? createDefaultSettings() : settings;
        const w = Math.max(1, gl.drawingBufferWidth);
        const h = Math.max(1, gl.drawingBufferHeight);

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, w, h);
        gl.useProgram(prog);

        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        const pLoc = gl.getAttribLocation(prog, 'a_position');
        const tLoc = gl.getAttribLocation(prog, 'a_texCoord');
        if (pLoc >= 0) {
          gl.enableVertexAttribArray(pLoc);
          gl.vertexAttribPointer(pLoc, 2, gl.FLOAT, false, 16, 0);
        }
        if (tLoc >= 0) {
          gl.enableVertexAttribArray(tLoc);
          gl.vertexAttribPointer(tLoc, 2, gl.FLOAT, false, 16, 8);
        }

        const lutData = buildCurveLutTexture(s.curveRgb, s.curveRed, s.curveGreen, s.curveBlue);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, curveTexRef.current);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, lutData);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, imageTexRef.current);

        const set1i = (n: string, v: number) => {
          const loc = gl.getUniformLocation(prog, n);
          if (loc !== null) gl.uniform1i(loc, v);
        };
        const set1f = (n: string, v: number) => {
          const loc = gl.getUniformLocation(prog, n);
          if (loc !== null) gl.uniform1f(loc, v);
        };
        const set2f = (n: string, x: number, y: number) => {
          const loc = gl.getUniformLocation(prog, n);
          if (loc !== null) gl.uniform2f(loc, x, y);
        };
        const set3f = (n: string, x: number, y: number, z: number) => {
          const loc = gl.getUniformLocation(prog, n);
          if (loc !== null) gl.uniform3f(loc, x, y, z);
        };
        const set4f = (n: string, x: number, y: number, z: number, k: number) => {
          const loc = gl.getUniformLocation(prog, n);
          if (loc !== null) gl.uniform4f(loc, x, y, z, k);
        };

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

        HSL_KEYS.forEach((k, i) => {
          set3f(`u_hsl${i}`, s.hsl[k].hue, s.hsl[k].sat, s.hsl[k].lum);
        });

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

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        // Compute lightweight histogram inside the same GL frame before endFrameEXP
        if (onHistogramUpdate && histFboRef.current && Platform.OS !== 'android') {
          gl.bindFramebuffer(gl.FRAMEBUFFER, histFboRef.current);
          gl.viewport(0, 0, 32, 32);
          set2f('u_resolution', 32, 32);
          set1f('u_splitX', -1.0);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          const pixels = new Uint8Array(32 * 32 * 4);
          gl.readPixels(0, 0, 32, 32, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);

          const r = new Array(64).fill(0);
          const gr = new Array(64).fill(0);
          const b = new Array(64).fill(0);
          const luma = new Array(64).fill(0);
          let maxCount = 1;
          for (let i = 0; i < 32 * 32; i++) {
            const idx = i * 4;
            const rb = pixels[idx] >> 2;
            const gb = pixels[idx + 1] >> 2;
            const bb = pixels[idx + 2] >> 2;
            const lb = Math.min(63, Math.round((0.2126 * pixels[idx] + 0.7152 * pixels[idx + 1] + 0.0722 * pixels[idx + 2]) / 4));
            r[rb]++;
            gr[gb]++;
            b[bb]++;
            luma[lb]++;
          }
          for (let i = 1; i < 63; i++) {
            maxCount = Math.max(maxCount, r[i], gr[i], b[i], luma[i]);
          }
          onHistogramUpdate({ r, g: gr, b, luma, maxCount });
        }

        gl.flush();
        gl.endFrameEXP();
      } catch (e: any) {
        console.warn('GL draw error:', e?.message);
      }
    };

    const onContextCreate = async (gl: ExpoWebGLRenderingContext) => {
      try {
        glRef.current = gl;
        const vs = compileShader(gl, gl.VERTEX_SHADER, MOBILE_VERTEX_SHADER);
        const fs = compileShader(gl, gl.FRAGMENT_SHADER, MOBILE_FRAGMENT_SHADER);
        if (!vs || !fs) {
          setGlError('GPU shader failed to compile on this device');
          return;
        }
        const prog = gl.createProgram();
        if (!prog) {
          setGlError('GPU program creation failed');
          return;
        }
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          setGlError(gl.getProgramInfoLog(prog) || 'Shader link failed');
          return;
        }
        programRef.current = prog;

        const quad = new Float32Array([-1, -1, 0, 1, 1, -1, 1, 1, -1, 1, 0, 0, 1, 1, 1, 0]);
        const buf = gl.createBuffer();
        if (!buf) {
          setGlError('GPU buffer creation failed');
          return;
        }
        quadBufRef.current = buf;
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

        const curveTex = gl.createTexture();
        if (curveTex) {
          curveTexRef.current = curveTex;
          gl.bindTexture(gl.TEXTURE_2D, curveTex);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        }

        if (Platform.OS !== 'android') {
          const hTex = gl.createTexture();
          const fbo = gl.createFramebuffer();
          if (hTex && fbo) {
            gl.bindTexture(gl.TEXTURE_2D, hTex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 32, 32, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            histFboRef.current = fbo;
            gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, hTex, 0);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          }
        }

        await loadTextureFromUri(gl, imageUri);
        readyRef.current = true;
        drawScene();
      } catch (e: any) {
        setGlError(e?.message || 'Unable to start GPU preview');
      }
    };

    useEffect(() => {
      if (!glRef.current || !readyRef.current) return;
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
          {glError ? (
            <View style={styles.fallbackBox}>
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} resizeMode="contain" />
              ) : null}
              <Text style={styles.fallbackText}>{glError}</Text>
            </View>
          ) : (
            <GLView style={styles.glView} onContextCreate={onContextCreate} />
          )}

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
  fallbackBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  fallbackText: {
    color: '#A1A1AA',
    fontSize: 12,
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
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
