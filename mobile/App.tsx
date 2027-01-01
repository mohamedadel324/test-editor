import React, { useCallback, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';

import {
  cloneSettings,
  createDefaultSettings,
  type CurvePoint,
  type EditSettings,
  type HistogramData,
  type HslBandKey,
} from './src/types/editor';
import { applyPresetWithIntensity, FILTER_PRESETS, type MobileMoodPreset } from './src/data/presets';
import { GLPhotoCanvas, type GLPhotoCanvasHandle } from './src/components/GLPhotoCanvas';
import { MobileSlider } from './src/components/MobileSlider';
import { MobileHistogram } from './src/components/MobileHistogram';
import { MobileToneCurve } from './src/components/MobileToneCurve';
import { SnapCameraScreen } from './src/components/SnapCameraScreen';

type ToolTab = 'presets' | 'crop' | 'light' | 'color' | 'effects' | 'detail' | 'camera';

const TOOL_TABS: { id: ToolTab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'presets', label: 'Presets', icon: 'albums-outline' },
  { id: 'crop', label: 'Crop', icon: 'crop-outline' },
  { id: 'light', label: 'Light', icon: 'sunny-outline' },
  { id: 'color', label: 'Color', icon: 'color-palette-outline' },
  { id: 'effects', label: 'Effects', icon: 'aperture-outline' },
  { id: 'detail', label: 'Detail', icon: 'triangle-outline' },
  { id: 'camera', label: 'Camera', icon: 'camera-outline' },
];

const HSL_BANDS: { key: HslBandKey; label: string; color: string }[] = [
  { key: 'red', label: 'Red', color: '#EF4444' },
  { key: 'orange', label: 'Orange', color: '#F97316' },
  { key: 'yellow', label: 'Yellow', color: '#EAB308' },
  { key: 'green', label: 'Green', color: '#22C55E' },
  { key: 'aqua', label: 'Aqua', color: '#06B6D4' },
  { key: 'blue', label: 'Blue', color: '#3B82F6' },
  { key: 'purple', label: 'Purple', color: '#A855F7' },
  { key: 'magenta', label: 'Magenta', color: '#EC4899' },
];

const ASPECT_RATIOS = ['original', '1:1', '4:5', '3:2', '16:9', '9:16'];

function EditorScreen() {
  const [mode, setMode] = useState<'editor' | 'camera'>('editor');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageDims, setImageDims] = useState({ width: 1080, height: 1350 });

  const [settings, setSettings] = useState<EditSettings>(() => createDefaultSettings());
  const [history, setHistory] = useState<EditSettings[]>(() => [createDefaultSettings()]);
  const [historyIdx, setHistoryIdx] = useState(0);

  const [activeTab, setActiveTab] = useState<ToolTab>('color');
  const [colorSubTab, setColorSubTab] = useState<'wb' | 'mix' | 'grading'>('wb');
  const [lightSubTab, setLightSubTab] = useState<'sliders' | 'curve'>('sliders');
  const [moodCategory, setMoodCategory] = useState<string>('All');
  const [activePreset, setActivePreset] = useState<MobileMoodPreset>(FILTER_PRESETS[0]);
  const [presetIntensity, setPresetIntensity] = useState(100);
  const [activeHslBand, setActiveHslBand] = useState<HslBandKey>('red');

  const [showHistogram, setShowHistogram] = useState(false);
  const [histogram, setHistogram] = useState<HistogramData | null>(null);
  const [compareSplit, setCompareSplit] = useState(false);
  const [saving, setSaving] = useState(false);

  const canvasRef = useRef<GLPhotoCanvasHandle | null>(null);

  const commitHistory = useCallback(
    (nextSettings?: EditSettings) => {
      const snap = cloneSettings(nextSettings ?? settings);
      const sliced = history.slice(0, historyIdx + 1);
      const next = [...sliced, snap].slice(-40);
      setHistory(next);
      setHistoryIdx(next.length - 1);
    },
    [history, historyIdx, settings]
  );

  const updateSetting = useCallback(
    <K extends keyof EditSettings>(key: K, value: EditSettings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleUndo = () => {
    if (historyIdx <= 0) return;
    Haptics.selectionAsync();
    const idx = historyIdx - 1;
    setHistoryIdx(idx);
    setSettings(cloneSettings(history[idx]));
  };

  const handleRedo = () => {
    if (historyIdx >= history.length - 1) return;
    Haptics.selectionAsync();
    const idx = historyIdx + 1;
    setHistoryIdx(idx);
    setSettings(cloneSettings(history[idx]));
  };

  const handleResetAll = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    const def = createDefaultSettings();
    setSettings(def);
    setActivePreset(FILTER_PRESETS[0]);
    setPresetIntensity(100);
    commitHistory(def);
  };

  const handleAutoEnhance = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const next: EditSettings = {
      ...settings,
      exposure: 0.15,
      contrast: 16,
      highlights: -28,
      shadows: 30,
      whites: 12,
      blacks: -10,
      vibrance: 22,
      clarity: 16,
      sharpen: 18,
    };
    setSettings(next);
    commitHistory(next);
  };

  const handlePickImage = async (fromCamera: boolean) => {
    try {
      if (fromCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission needed', 'Camera access is required.');
          return;
        }
        const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
        if (!res.canceled && res.assets[0]) {
          const a = res.assets[0];
          setImageUri(a.uri);
          setImageDims({ width: a.width || 1080, height: a.height || 1350 });
          setMode('editor');
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission needed', 'Photo library access is required.');
          return;
        }
        const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
        if (!res.canceled && res.assets[0]) {
          const a = res.assets[0];
          setImageUri(a.uri);
          setImageDims({ width: a.width || 1080, height: a.height || 1350 });
          setMode('editor');
        }
      }
    } catch (err: any) {
      Alert.alert('Import failed', err?.message ?? 'Could not load image');
    }
  };

  const handleExport = async () => {
    if (!canvasRef.current || saving) return;
    setSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const uri = await canvasRef.current.captureSnapshot('jpeg', 0.95);
      if (!uri || typeof uri !== 'string') {
        if (Platform.OS === 'web') {
          Alert.alert('Export Ready', 'Snapshot captured! Use iOS or Android to save to Photos.');
          return;
        }
        throw new Error('Snapshot failed');
      }
      const perm = await MediaLibrary.requestPermissionsAsync();
      if (perm.granted) {
        await MediaLibrary.saveToLibraryAsync(uri);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Saved to Photos', 'Your edited photo has been saved.', [
          { text: 'Share...', onPress: () => Sharing.shareAsync(uri) },
          { text: 'Done', style: 'default' },
        ]);
      } else {
        await Sharing.shareAsync(uri);
      }
    } catch (err: any) {
      Alert.alert('Export Error', err?.message ?? 'Could not export image');
    } finally {
      setSaving(false);
    }
  };

  const handleSelectPreset = (preset: MobileMoodPreset) => {
    Haptics.selectionAsync();
    setActivePreset(preset);
    const next = applyPresetWithIntensity(preset, presetIntensity, {
      crop: settings.crop,
      rotate90: settings.rotate90,
      straighten: settings.straighten,
      flipH: settings.flipH,
      flipV: settings.flipV,
      aspectRatio: settings.aspectRatio,
    });
    setSettings(next);
    commitHistory(next);
  };

  const handlePresetIntensityChange = (val: number) => {
    setPresetIntensity(val);
    const next = applyPresetWithIntensity(activePreset, val, {
      crop: settings.crop,
      rotate90: settings.rotate90,
      straighten: settings.straighten,
      flipH: settings.flipH,
      flipV: settings.flipV,
      aspectRatio: settings.aspectRatio,
    });
    setSettings(next);
  };

  const handleAspectRatio = (ratio: string) => {
    Haptics.selectionAsync();
    let crop = { x: 0, y: 0, w: 1, h: 1 };
    if (ratio !== 'original') {
      const [rw, rh] = ratio.split(':').map(Number);
      const target = rw / rh;
      const imgAspect = imageDims.width / Math.max(1, imageDims.height);
      if (target > imgAspect) {
        const h = imgAspect / target;
        crop = { x: 0, y: (1 - h) / 2, w: 1, h };
      } else {
        const w = target / imgAspect;
        crop = { x: (1 - w) / 2, y: 0, w, h: 1 };
      }
    }
    const next = { ...settings, aspectRatio: ratio, crop };
    setSettings(next);
    commitHistory(next);
  };

  const handleCurveChange = (ch: 'rgb' | 'red' | 'green' | 'blue', pts: CurvePoint[]) => {
    const key =
      ch === 'rgb' ? 'curveRgb' : ch === 'red' ? 'curveRed' : ch === 'green' ? 'curveGreen' : 'curveBlue';
    updateSetting(key, pts);
  };

  const moodCategories = ['All', 'Cinematic', 'Film', 'Portrait', 'Moody', 'Vibrant', 'B&W'];
  const visibleMoods =
    moodCategory === 'All'
      ? FILTER_PRESETS
      : FILTER_PRESETS.filter((p) => p.category === moodCategory || p.id === 'original');

  const renderDrawer = () => {
    switch (activeTab) {
      case 'presets':
        return (
          <View style={styles.drawerInner}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subPillRow}>
              {moodCategories.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.subPill, moodCategory === cat && styles.subPillActive]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setMoodCategory(cat);
                  }}
                >
                  <Text style={[styles.subPillText, moodCategory === cat && styles.subPillTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetScroll}>
              {visibleMoods.map((p) => {
                const isActive = activePreset.id === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={[styles.presetCard, isActive && styles.presetCardActive]}
                    onPress={() => handleSelectPreset(p)}
                  >
                    <View style={[styles.presetThumb, { backgroundColor: p.gradient[0] }]}>
                      {imageUri ? (
                        <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                      ) : null}
                      <View style={[StyleSheet.absoluteFill, { backgroundColor: p.tintOverlay }]} />
                    </View>
                    <Text numberOfLines={1} style={[styles.presetName, isActive && { color: '#38BDF8' }]}>
                      {p.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {activePreset.id !== 'original' && (
              <View style={styles.sliderPad}>
                <MobileSlider
                  label="Amount"
                  value={presetIntensity}
                  min={0}
                  max={100}
                  defaultValue={100}
                  accentColor="#38BDF8"
                  unit="%"
                  onChange={handlePresetIntensityChange}
                  onCommit={() => commitHistory()}
                />
              </View>
            )}
          </View>
        );

      case 'light':
        return (
          <View style={styles.drawerInner}>
            <View style={styles.subHeaderBar}>
              <View style={styles.subHeaderLeft}>
                <TouchableOpacity
                  style={[styles.lrChip, lightSubTab === 'sliders' && styles.lrChipActive]}
                  onPress={() => setLightSubTab('sliders')}
                >
                  <Text style={[styles.lrChipText, lightSubTab === 'sliders' && styles.lrChipTextActive]}>Sliders</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.lrChip, lightSubTab === 'curve' && styles.lrChipActive]}
                  onPress={() => setLightSubTab('curve')}
                >
                  <Text style={[styles.lrChipText, lightSubTab === 'curve' && styles.lrChipTextActive]}>Curve</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.autoInlineBtn} onPress={handleAutoEnhance}>
                <Ionicons name="sparkles-outline" size={13} color="#38BDF8" />
                <Text style={styles.autoInlineText}>Auto</Text>
              </TouchableOpacity>
            </View>

            {lightSubTab === 'sliders' ? (
              <ScrollView style={styles.slidersScroll} showsVerticalScrollIndicator={false}>
                <MobileSlider label="Exposure" value={settings.exposure} min={-5} max={5} step={0.05} onChange={(v) => updateSetting('exposure', v)} onCommit={() => commitHistory()} />
                <MobileSlider label="Contrast" value={settings.contrast} min={-100} max={100} onChange={(v) => updateSetting('contrast', v)} onCommit={() => commitHistory()} />
                <MobileSlider label="Highlights" value={settings.highlights} min={-100} max={100} onChange={(v) => updateSetting('highlights', v)} onCommit={() => commitHistory()} />
                <MobileSlider label="Shadows" value={settings.shadows} min={-100} max={100} onChange={(v) => updateSetting('shadows', v)} onCommit={() => commitHistory()} />
                <MobileSlider label="Whites" value={settings.whites} min={-100} max={100} onChange={(v) => updateSetting('whites', v)} onCommit={() => commitHistory()} />
                <MobileSlider label="Blacks" value={settings.blacks} min={-100} max={100} onChange={(v) => updateSetting('blacks', v)} onCommit={() => commitHistory()} />
              </ScrollView>
            ) : (
              <View style={styles.curveWrap}>
                <MobileToneCurve
                  curveRgb={settings.curveRgb}
                  curveRed={settings.curveRed}
                  curveGreen={settings.curveGreen}
                  curveBlue={settings.curveBlue}
                  onChange={handleCurveChange}
                  onCommit={(ch, pts) => {
                    handleCurveChange(ch, pts);
                    commitHistory();
                  }}
                />
              </View>
            )}
          </View>
        );

      case 'color': {
        const band = HSL_BANDS.find((b) => b.key === activeHslBand)!;
        const val = settings.hsl[activeHslBand];
        const updateHsl = (prop: 'hue' | 'sat' | 'lum', v: number) => {
          setSettings((prev) => ({
            ...prev,
            hsl: { ...prev.hsl, [activeHslBand]: { ...prev.hsl[activeHslBand], [prop]: v } },
          }));
        };

        return (
          <View style={styles.drawerInner}>
            <View style={styles.subHeaderBar}>
              <View style={styles.subHeaderLeft}>
                <TouchableOpacity
                  style={[styles.lrChip, settings.saturation === -100 && styles.lrChipActive]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    const next = { ...settings, saturation: settings.saturation === -100 ? 0 : -100 };
                    setSettings(next);
                    commitHistory(next);
                  }}
                >
                  <Text style={[styles.lrChipText, settings.saturation === -100 && styles.lrChipTextActive]}>B&amp;W</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.lrChip, colorSubTab === 'wb' && styles.lrChipActive]}
                  onPress={() => setColorSubTab('wb')}
                >
                  <Text style={[styles.lrChipText, colorSubTab === 'wb' && styles.lrChipTextActive]}>Color</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.lrChip, colorSubTab === 'grading' && styles.lrChipActive]}
                  onPress={() => setColorSubTab('grading')}
                >
                  <Text style={[styles.lrChipText, colorSubTab === 'grading' && styles.lrChipTextActive]}>Grading</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.lrChip, colorSubTab === 'mix' && styles.lrChipActive]}
                  onPress={() => setColorSubTab('mix')}
                >
                  <Text style={[styles.lrChipText, colorSubTab === 'mix' && styles.lrChipTextActive]}>Mix</Text>
                </TouchableOpacity>
              </View>
            </View>

            {colorSubTab === 'wb' && (
              <ScrollView style={styles.slidersScroll} showsVerticalScrollIndicator={false}>
                <MobileSlider
                  label="Temp"
                  value={settings.temperature}
                  min={-100}
                  max={100}
                  gradientColors={['#3B82F6', '#71717A', '#F59E0B']}
                  onChange={(v) => updateSetting('temperature', v)}
                  onCommit={() => commitHistory()}
                />
                <MobileSlider
                  label="Tint"
                  value={settings.tint}
                  min={-100}
                  max={100}
                  gradientColors={['#22C55E', '#71717A', '#EC4899']}
                  onChange={(v) => updateSetting('tint', v)}
                  onCommit={() => commitHistory()}
                />
                <MobileSlider
                  label="Vibrance"
                  value={settings.vibrance}
                  min={-100}
                  max={100}
                  gradientColors={['#52525B', '#EF4444', '#EAB308', '#22C55E', '#3B82F6']}
                  onChange={(v) => updateSetting('vibrance', v)}
                  onCommit={() => commitHistory()}
                />
                <MobileSlider
                  label="Saturation"
                  value={settings.saturation}
                  min={-100}
                  max={100}
                  gradientColors={['#3F3F46', '#EF4444', '#22C55E', '#3B82F6', '#EC4899']}
                  onChange={(v) => updateSetting('saturation', v)}
                  onCommit={() => commitHistory()}
                />
              </ScrollView>
            )}

            {colorSubTab === 'mix' && (
              <View style={styles.drawerInner}>
                <View style={styles.hslDotsRow}>
                  {HSL_BANDS.map((b) => {
                    const active = activeHslBand === b.key;
                    return (
                      <TouchableOpacity
                        key={b.key}
                        style={[styles.hslDotBtn, active && styles.hslDotBtnActive]}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setActiveHslBand(b.key);
                        }}
                      >
                        <View style={[styles.hslColorCircle, { backgroundColor: b.color }]} />
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <View style={styles.sliderPad}>
                  <MobileSlider label={`${band.label} Hue`} value={val.hue} min={-100} max={100} accentColor={band.color} onChange={(v) => updateHsl('hue', v)} onCommit={() => commitHistory()} />
                  <MobileSlider label={`${band.label} Saturation`} value={val.sat} min={-100} max={100} accentColor={band.color} onChange={(v) => updateHsl('sat', v)} onCommit={() => commitHistory()} />
                  <MobileSlider label={`${band.label} Luminance`} value={val.lum} min={-100} max={100} accentColor={band.color} onChange={(v) => updateHsl('lum', v)} onCommit={() => commitHistory()} />
                </View>
              </View>
            )}

            {colorSubTab === 'grading' && (
              <ScrollView style={styles.slidersScroll} showsVerticalScrollIndicator={false}>
                <MobileSlider
                  label="Shadows Hue"
                  value={settings.shadowHue}
                  min={0}
                  max={360}
                  defaultValue={220}
                  unit="°"
                  gradientColors={['#EF4444', '#EAB308', '#22C55E', '#06B6D4', '#3B82F6', '#A855F7', '#EF4444']}
                  onChange={(v) => updateSetting('shadowHue', v)}
                  onCommit={() => commitHistory()}
                />
                <MobileSlider label="Shadows Sat" value={settings.shadowSat} min={0} max={100} onChange={(v) => updateSetting('shadowSat', v)} onCommit={() => commitHistory()} />
                <MobileSlider
                  label="Highlights Hue"
                  value={settings.highlightHue}
                  min={0}
                  max={360}
                  defaultValue={40}
                  unit="°"
                  gradientColors={['#EF4444', '#EAB308', '#22C55E', '#06B6D4', '#3B82F6', '#A855F7', '#EF4444']}
                  onChange={(v) => updateSetting('highlightHue', v)}
                  onCommit={() => commitHistory()}
                />
                <MobileSlider label="Highlights Sat" value={settings.highlightSat} min={0} max={100} onChange={(v) => updateSetting('highlightSat', v)} onCommit={() => commitHistory()} />
                <MobileSlider label="Balance" value={settings.gradingBalance} min={-100} max={100} onChange={(v) => updateSetting('gradingBalance', v)} onCommit={() => commitHistory()} />
              </ScrollView>
            )}
          </View>
        );
      }

      case 'effects':
        return (
          <ScrollView style={styles.slidersScroll} showsVerticalScrollIndicator={false}>
            <MobileSlider label="Clarity" value={settings.clarity} min={-100} max={100} onChange={(v) => updateSetting('clarity', v)} onCommit={() => commitHistory()} />
            <MobileSlider label="Dehaze" value={settings.dehaze} min={-100} max={100} onChange={(v) => updateSetting('dehaze', v)} onCommit={() => commitHistory()} />
            <MobileSlider label="Fade" value={settings.fade} min={0} max={100} onChange={(v) => updateSetting('fade', v)} onCommit={() => commitHistory()} />
            <MobileSlider label="Vignette" value={settings.vignetteAmount} min={-100} max={100} onChange={(v) => updateSetting('vignetteAmount', v)} onCommit={() => commitHistory()} />
            <MobileSlider label="Grain" value={settings.grainAmount} min={0} max={100} onChange={(v) => updateSetting('grainAmount', v)} onCommit={() => commitHistory()} />
          </ScrollView>
        );

      case 'detail':
        return (
          <ScrollView style={styles.slidersScroll} showsVerticalScrollIndicator={false}>
            <MobileSlider label="Sharpening" value={settings.sharpen} min={0} max={100} onChange={(v) => updateSetting('sharpen', v)} onCommit={() => commitHistory()} />
            <MobileSlider label="Grain Size" value={settings.grainSize} min={1} max={100} defaultValue={28} onChange={(v) => updateSetting('grainSize', v)} onCommit={() => commitHistory()} />
            <MobileSlider label="Vignette Feather" value={settings.vignetteFeather} min={0} max={100} defaultValue={55} onChange={(v) => updateSetting('vignetteFeather', v)} onCommit={() => commitHistory()} />
          </ScrollView>
        );

      case 'crop':
        return (
          <View style={styles.drawerInner}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subPillRow}>
              {ASPECT_RATIOS.map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[styles.subPill, settings.aspectRatio === r && styles.subPillActive]}
                  onPress={() => handleAspectRatio(r)}
                >
                  <Text style={[styles.subPillText, settings.aspectRatio === r && styles.subPillTextActive]}>
                    {r.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.transformRow}>
              <TouchableOpacity
                style={styles.transformBtn}
                onPress={() => {
                  Haptics.selectionAsync();
                  const next = { ...settings, rotate90: (((settings.rotate90 + 3) % 4) as 0 | 1 | 2 | 3) };
                  setSettings(next);
                  commitHistory(next);
                }}
              >
                <Ionicons name="refresh-outline" size={15} color="#E4E4E7" style={{ transform: [{ scaleX: -1 }] }} />
                <Text style={styles.transformBtnText}>90° L</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.transformBtn}
                onPress={() => {
                  Haptics.selectionAsync();
                  const next = { ...settings, rotate90: (((settings.rotate90 + 1) % 4) as 0 | 1 | 2 | 3) };
                  setSettings(next);
                  commitHistory(next);
                }}
              >
                <Ionicons name="refresh-outline" size={15} color="#E4E4E7" />
                <Text style={styles.transformBtnText}>90° R</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.transformBtn, settings.flipH && styles.transformBtnActive]}
                onPress={() => {
                  Haptics.selectionAsync();
                  const next = { ...settings, flipH: !settings.flipH };
                  setSettings(next);
                  commitHistory(next);
                }}
              >
                <Ionicons name="swap-horizontal-outline" size={15} color="#E4E4E7" />
                <Text style={styles.transformBtnText}>Flip H</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.transformBtn, settings.flipV && styles.transformBtnActive]}
                onPress={() => {
                  Haptics.selectionAsync();
                  const next = { ...settings, flipV: !settings.flipV };
                  setSettings(next);
                  commitHistory(next);
                }}
              >
                <Ionicons name="swap-vertical-outline" size={15} color="#E4E4E7" />
                <Text style={styles.transformBtnText}>Flip V</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.sliderPad}>
              <MobileSlider label="Straighten" value={settings.straighten} min={-45} max={45} step={0.5} unit="°" onChange={(v) => updateSetting('straighten', v)} onCommit={() => commitHistory()} />
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  if (mode === 'camera') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <StatusBar style="light" />
        <SnapCameraScreen
          selectedPreset={activePreset}
          previewUri={imageUri}
          onSelectPreset={handleSelectPreset}
          onCapture={(uri, w, h) => {
            setImageUri(uri);
            setImageDims({ width: w, height: h });
            setMode('editor');
          }}
          onPickGallery={() => handlePickImage(false)}
          onUseSample={() => setMode('editor')}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="light" />

      {/* Lightroom-style minimal Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          <TouchableOpacity style={styles.topIconBtn} onPress={() => handlePickImage(false)}>
            <Ionicons name="images-outline" size={19} color="#E4E4E7" />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Edit</Text>
        </View>

        <View style={styles.topRight}>
          <TouchableOpacity
            style={[styles.topIconBtn, historyIdx <= 0 && styles.disabledBtn]}
            disabled={historyIdx <= 0}
            onPress={handleUndo}
          >
            <Ionicons name="arrow-undo-outline" size={19} color="#E4E4E7" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.topIconBtn, historyIdx >= history.length - 1 && styles.disabledBtn]}
            disabled={historyIdx >= history.length - 1}
            onPress={handleRedo}
          >
            <Ionicons name="arrow-redo-outline" size={19} color="#E4E4E7" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.topIconBtn}
            onPress={() => {
              Haptics.selectionAsync();
              setCompareSplit((v) => !v);
            }}
          >
            <Ionicons name="contrast-outline" size={19} color={compareSplit ? '#38BDF8' : '#E4E4E7'} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.topIconBtn} onPress={() => setShowHistogram((v) => !v)}>
            <Ionicons name="stats-chart-outline" size={18} color={showHistogram ? '#38BDF8' : '#E4E4E7'} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.topIconBtn} onPress={handleResetAll}>
            <Ionicons name="refresh-outline" size={19} color="#E4E4E7" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.topIconBtn} onPress={handleExport} disabled={saving}>
            <Ionicons name="share-outline" size={19} color="#38BDF8" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Full-Bleed Darkroom Photo Canvas */}
      <View style={styles.canvasArea}>
        <GLPhotoCanvas
          ref={canvasRef}
          imageUri={imageUri}
          imageWidth={imageDims.width}
          imageHeight={imageDims.height}
          settings={settings}
          compareSplit={compareSplit}
          onHistogramUpdate={setHistogram}
        />

        {showHistogram && (
          <View style={styles.floatingHistogram} pointerEvents="none">
            <MobileHistogram data={histogram} />
          </View>
        )}
      </View>

      {/* Lightroom-style Bottom Tool Drawer + Dock */}
      <View style={styles.bottomPanel}>
        <View style={styles.drawer}>{renderDrawer()}</View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dockRow}>
          {TOOL_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                style={styles.dockItem}
                onPress={() => {
                  Haptics.selectionAsync();
                  if (t.id === 'camera') {
                    setMode('camera');
                  } else {
                    setActiveTab(t.id);
                  }
                }}
              >
                <Ionicons name={t.icon} size={20} color={active ? '#38BDF8' : '#8E8E93'} />
                <Text style={[styles.dockLabel, active && styles.dockLabelActive]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: string | null }
> {
  state = { error: null as string | null };

  static getDerivedStateFromError(error: Error) {
    return { error: error?.message || 'Unexpected error' };
  }

  render() {
    if (this.state.error) {
      return (
        <View style={{ flex: 1, backgroundColor: '#121214', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Text style={{ color: '#F4F4F5', fontSize: 16, fontWeight: '600', marginBottom: 8 }}>
            Lumina Studio hit an error
          </Text>
          <Text style={{ color: '#A1A1AA', fontSize: 12, textAlign: 'center', marginBottom: 18 }}>
            {this.state.error}
          </Text>
          <TouchableOpacity
            onPress={() => this.setState({ error: null })}
            style={{ backgroundColor: '#38BDF8', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8 }}
          >
            <Text style={{ color: '#09090B', fontWeight: '700' }}>Reload</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <SafeAreaProvider>
        <EditorScreen />
      </SafeAreaProvider>
    </AppErrorBoundary>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#121214',
  },
  topBar: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    backgroundColor: '#121214',
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  topTitle: {
    color: '#F4F4F5',
    fontSize: 16,
    fontWeight: '600',
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  topIconBtn: {
    padding: 4,
  },
  disabledBtn: {
    opacity: 0.3,
  },
  canvasArea: {
    flex: 1,
    backgroundColor: '#0C0C0E',
    position: 'relative',
  },
  floatingHistogram: {
    position: 'absolute',
    top: 10,
    left: 12,
  },
  bottomPanel: {
    backgroundColor: '#18181B',
    borderTopWidth: 1,
    borderColor: '#27272A',
  },
  drawer: {
    height: 196,
    paddingTop: 8,
  },
  drawerInner: {
    flex: 1,
  },
  subHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    marginBottom: 6,
  },
  subHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lrChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#232328',
  },
  lrChipActive: {
    backgroundColor: '#32323A',
    borderWidth: 1,
    borderColor: '#52525B',
  },
  lrChipText: {
    color: '#A1A1AA',
    fontSize: 11.5,
    fontWeight: '600',
  },
  lrChipTextActive: {
    color: '#FFFFFF',
  },
  autoInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
  },
  autoInlineText: {
    color: '#38BDF8',
    fontSize: 11.5,
    fontWeight: '600',
  },
  slidersScroll: {
    paddingHorizontal: 16,
  },
  sliderPad: {
    paddingHorizontal: 16,
  },
  curveWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  subPillRow: {
    paddingHorizontal: 14,
    gap: 6,
    height: 30,
    alignItems: 'center',
    marginBottom: 6,
  },
  subPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 5,
    backgroundColor: '#232328',
  },
  subPillActive: {
    backgroundColor: '#38BDF8',
  },
  subPillText: {
    color: '#A1A1AA',
    fontSize: 11,
    fontWeight: '600',
  },
  subPillTextActive: {
    color: '#09090B',
  },
  presetScroll: {
    paddingHorizontal: 14,
    gap: 8,
    alignItems: 'center',
  },
  presetCard: {
    width: 72,
    alignItems: 'center',
  },
  presetCardActive: {},
  presetThumb: {
    width: 68,
    height: 68,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#2E2E36',
  },
  presetName: {
    marginTop: 4,
    color: '#D4D4D8',
    fontSize: 10.5,
    fontWeight: '500',
  },
  hslDotsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginBottom: 8,
  },
  hslDotBtn: {
    padding: 4,
    borderRadius: 16,
  },
  hslDotBtnActive: {
    backgroundColor: '#2E2E36',
  },
  hslColorCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  transformRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    gap: 8,
    marginBottom: 6,
  },
  transformBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 32,
    borderRadius: 6,
    backgroundColor: '#232328',
  },
  transformBtnActive: {
    borderWidth: 1,
    borderColor: '#38BDF8',
  },
  transformBtnText: {
    color: '#E4E4E7',
    fontSize: 11,
    fontWeight: '500',
  },
  dockRow: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderColor: '#25252A',
    gap: 4,
  },
  dockItem: {
    width: 62,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  dockLabel: {
    color: '#8E8E93',
    fontSize: 10.5,
    fontWeight: '500',
  },
  dockLabelActive: {
    color: '#38BDF8',
  },
});
