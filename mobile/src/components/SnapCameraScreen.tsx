import React, { useRef, useState } from 'react';
import {
  FlatList,
  Image,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions, type CameraType, type FlashMode } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { FILTER_PRESETS, type MobileMoodPreset } from '../data/presets';
import { FONTS } from '../theme';

interface SnapCameraScreenProps {
  selectedPreset: MobileMoodPreset;
  previewUri?: string | null;
  onSelectPreset: (preset: MobileMoodPreset) => void;
  onCapture: (uri: string, width: number, height: number) => void;
  onPickGallery: () => void;
  onUseSample: () => void;
}

export const SnapCameraScreen: React.FC<SnapCameraScreenProps> = ({
  selectedPreset,
  previewUri,
  onSelectPreset,
  onCapture,
  onPickGallery,
  onUseSample,
}) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<FlashMode>('off');
  const [capturing, setCapturing] = useState(false);

  const cameraRef = useRef<CameraView | null>(null);
  const listRef = useRef<FlatList<MobileMoodPreset> | null>(null);

  const selectedIndex = Math.max(
    0,
    FILTER_PRESETS.findIndex((p) => p.id === selectedPreset.id)
  );
  const selectedIndexRef = useRef(selectedIndex);
  selectedIndexRef.current = selectedIndex;

  const selectByIndex = (idx: number) => {
    const clamped = Math.max(0, Math.min(FILTER_PRESETS.length - 1, idx));
    const preset = FILTER_PRESETS[clamped];
    Haptics.selectionAsync();
    onSelectPreset(preset);
    listRef.current?.scrollToIndex({ index: clamped, animated: true, viewPosition: 0.5 });
  };

  // Swipe left/right anywhere on the camera preview to switch moods like Snapchat
  const swipeResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 22 && Math.abs(g.dy) < 30,
      onPanResponderRelease: (_, g) => {
        if (g.dx < -40) {
          selectByIndex(selectedIndexRef.current + 1);
        } else if (g.dx > 40) {
          selectByIndex(selectedIndexRef.current - 1);
        }
      },
    })
  ).current;

  const handleSnap = async () => {
    if (!cameraRef.current || capturing) return;
    setCapturing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.92,
        skipProcessing: false,
      });
      if (photo?.uri) {
        onCapture(photo.uri, photo.width || 1080, photo.height || 1440);
      }
    } finally {
      setCapturing(false);
    }
  };

  // Subtle live color-mood preview overlay on top of the camera feed
  const overlayTint =
    selectedPreset.id === 'original' ? 'transparent' : `${selectedPreset.gradient[0]}26`;

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionScreen}>
        <View style={styles.permissionCard}>
          <View style={styles.permIcon}>
            <Ionicons name="camera" size={32} color="#60A5FA" />
          </View>
          <Text style={styles.permTitle}>Instant Camera &amp; Moods</Text>
          <Text style={styles.permSub}>
            Allow camera access to shoot with live filters like Snapchat, or pick a photo from your library.
          </Text>
          <TouchableOpacity style={styles.permPrimaryBtn} onPress={requestPermission}>
            <Text style={styles.permPrimaryText}>Enable Camera</Text>
          </TouchableOpacity>
          <View style={styles.permRow}>
            <TouchableOpacity style={styles.permSecondaryBtn} onPress={onPickGallery}>
              <Ionicons name="images-outline" size={16} color="#E4E4E7" />
              <Text style={styles.permSecondaryText}>Gallery</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.permSecondaryBtn} onPress={onUseSample}>
              <Ionicons name="sparkles-outline" size={16} color="#E4E4E7" />
              <Text style={styles.permSecondaryText}>Sample</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container} {...swipeResponder.panHandlers}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing={facing}
        flash={flash}
      >
        {/* Live Mood Tint Preview */}
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: overlayTint }]}
        />

        {/* Top Floating Controls */}
        <View style={styles.topControls}>
          <TouchableOpacity style={styles.glassCircle} onPress={onUseSample}>
            <Ionicons name="sparkles-outline" size={18} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.moodPill}>
            <View style={[styles.moodPillDot, { backgroundColor: selectedPreset.accent }]} />
            <Text style={styles.moodPillText}>{selectedPreset.name}</Text>
          </View>

          <View style={styles.topRightGroup}>
            <TouchableOpacity
              style={styles.glassCircle}
              onPress={() => {
                Haptics.selectionAsync();
                setFlash((f) => (f === 'off' ? 'on' : 'off'));
              }}
            >
              <Ionicons
                name={flash === 'on' ? 'flash' : 'flash-off'}
                size={18}
                color={flash === 'on' ? '#FBBF24' : '#FFFFFF'}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.glassCircle}
              onPress={() => {
                Haptics.selectionAsync();
                setFacing((f) => (f === 'back' ? 'front' : 'back'));
              }}
            >
              <Ionicons name="camera-reverse-outline" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Bottom Snapchat-Style Filter Bubbles + Shutter */}
        <View style={styles.bottomControls}>
          <Text style={styles.swipeHint}>Swipe left or right for moods</Text>

          <FlatList
            ref={listRef}
            horizontal
            data={FILTER_PRESETS}
            keyExtractor={(item) => item.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.lensList}
            getItemLayout={(_, index) => ({ length: 72, offset: 72 * index, index })}
            renderItem={({ item, index }) => {
              const active = item.id === selectedPreset.id;
              return (
                <TouchableOpacity
                  style={styles.lensItem}
                  onPress={() => selectByIndex(index)}
                >
                  <View
                    style={[
                      styles.lensBubble,
                      { backgroundColor: item.gradient[0] },
                      active && styles.lensBubbleActive,
                    ]}
                  >
                    {previewUri ? (
                      <Image source={{ uri: previewUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    ) : (
                      <View style={[styles.lensInnerDot, { backgroundColor: item.gradient[1] }]} />
                    )}
                    <View
                      style={[
                        StyleSheet.absoluteFill,
                        { backgroundColor: item.tintOverlay },
                      ]}
                    />
                  </View>
                  <Text numberOfLines={1} style={[styles.lensLabel, active && styles.lensLabelActive]}>
                    {item.name}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />

          <View style={styles.shutterRow}>
            <TouchableOpacity style={styles.sideBtn} onPress={onPickGallery}>
              <Ionicons name="images-outline" size={24} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.shutterOuter, { borderColor: selectedPreset.accent }]}
              onPress={handleSnap}
              disabled={capturing}
            >
              <View style={styles.shutterInner} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.sideBtn} onPress={onUseSample}>
              <Ionicons name="options-outline" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </CameraView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090B',
  },
  camera: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  topRightGroup: {
    flexDirection: 'row',
    gap: 10,
  },
  glassCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(15, 15, 20, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(15, 15, 20, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  moodPillDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  moodPillText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semibold,
    fontSize: 13,
  },
  bottomControls: {
    paddingBottom: 20,
    gap: 12,
  },
  swipeHint: {
    textAlign: 'center',
    color: 'rgba(255,255,255,0.72)',
    fontFamily: FONTS.medium,
    fontSize: 12,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 4,
  },
  lensList: {
    paddingHorizontal: 16,
    gap: 10,
  },
  lensItem: {
    width: 62,
    alignItems: 'center',
    gap: 5,
  },
  lensBubble: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  lensBubbleActive: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  lensInnerDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    opacity: 0.85,
  },
  lensLabel: {
    color: 'rgba(255,255,255,0.75)',
    fontFamily: FONTS.medium,
    fontSize: 11,
  },
  lensLabelActive: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
  },
  shutterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 24,
  },
  sideBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(15, 15, 20, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterOuter: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#FFFFFF',
  },
  permissionScreen: {
    flex: 1,
    backgroundColor: '#09090B',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  permissionCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#141418',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 12,
  },
  permIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permTitle: {
    color: '#F4F4F5',
    fontSize: 18,
    fontWeight: '700',
  },
  permSub: {
    color: '#A1A1AA',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  permPrimaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 999,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  permPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  permRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  permSecondaryBtn: {
    flex: 1,
    height: 40,
    borderRadius: 999,
    backgroundColor: '#1F1F26',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  permSecondaryText: {
    color: '#E4E4E7',
    fontSize: 12,
    fontWeight: '600',
  },
});
