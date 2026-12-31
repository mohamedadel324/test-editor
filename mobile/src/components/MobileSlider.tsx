import React, { useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';

interface MobileSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  gradientColors?: [string, string, ...string[]];
  accentColor?: string;
  unit?: string;
  onChange: (val: number) => void;
  onCommit?: () => void;
}

export const MobileSlider: React.FC<MobileSliderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  defaultValue = 0,
  gradientColors,
  accentColor = '#38BDF8',
  unit = '',
  onChange,
  onCommit,
}) => {
  const [trackWidth, setTrackWidth] = useState(260);
  const lastTapRef = useRef(0);
  const gradId = useRef(`g_${Math.random().toString(36).slice(2, 8)}`).current;

  const snapValue = (raw: number) => {
    const clamped = Math.max(min, Math.min(max, raw));
    const stepped = Math.round(clamped / step) * step;
    return Number(stepped.toFixed(2));
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const x = evt.nativeEvent.locationX;
        const ratio = Math.max(0, Math.min(1, x / Math.max(1, trackWidth)));
        onChange(snapValue(min + ratio * (max - min)));
      },
      onPanResponderMove: (evt) => {
        const x = evt.nativeEvent.locationX;
        const ratio = Math.max(0, Math.min(1, x / Math.max(1, trackWidth)));
        onChange(snapValue(min + ratio * (max - min)));
      },
      onPanResponderRelease: () => {
        onCommit?.();
      },
    })
  ).current;

  const handleLabelPress = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 320) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onChange(defaultValue);
      onCommit?.();
    }
    lastTapRef.current = now;
  };

  const pct = ((value - min) / (max - min)) * 100;
  const zeroPct = ((0 - min) / (max - min)) * 100;
  const isBipolar = min < 0 && max > 0;
  const isModified = Math.abs(value - defaultValue) > 0.001;

  const formatted =
    step < 1
      ? `${value > 0 ? '+' : ''}${value.toFixed(2)}${unit}`
      : `${value > 0 && min < 0 ? '+' : ''}${Math.round(value)}${unit}`;

  return (
    <View style={styles.container}>
      <TouchableOpacity activeOpacity={0.7} onPress={handleLabelPress} style={styles.headerRow}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.value, isModified && styles.valueModified]}>{formatted}</Text>
      </TouchableOpacity>

      <View
        style={styles.trackTouchArea}
        onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
        {...panResponder.panHandlers}
      >
        <View style={styles.trackBg}>
          {gradientColors ? (
            <Svg width="100%" height={3} style={StyleSheet.absoluteFill}>
              <Defs>
                <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                  {gradientColors.map((col, idx) => (
                    <Stop
                      key={idx}
                      offset={`${(idx / (gradientColors.length - 1)) * 100}%`}
                      stopColor={col}
                    />
                  ))}
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="3" rx="1.5" fill={`url(#${gradId})`} />
            </Svg>
          ) : isBipolar ? (
            <View
              style={[
                styles.trackFill,
                {
                  backgroundColor: accentColor,
                  left: `${Math.min(pct, zeroPct)}%`,
                  width: `${Math.abs(pct - zeroPct)}%`,
                },
              ]}
            />
          ) : (
            <View
              style={[
                styles.trackFill,
                {
                  backgroundColor: accentColor,
                  left: '0%',
                  width: `${pct}%`,
                },
              ]}
            />
          )}
          {isBipolar && <View style={[styles.zeroTick, { left: `${zeroPct}%` }]} />}
        </View>

        <View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              left: `${pct}%`,
              borderColor: isModified ? '#FFFFFF' : '#A1A1AA',
            },
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 3,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  label: {
    color: '#D4D4D8',
    fontSize: 12.5,
    fontWeight: '400',
    letterSpacing: 0.1,
  },
  value: {
    color: '#71717A',
    fontSize: 12,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  valueModified: {
    color: '#F4F4F5',
  },
  trackTouchArea: {
    height: 26,
    justifyContent: 'center',
  },
  trackBg: {
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#303036',
    overflow: 'hidden',
  },
  trackFill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderRadius: 1.5,
  },
  zeroTick: {
    position: 'absolute',
    top: -1,
    bottom: -1,
    width: 1.5,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  thumb: {
    position: 'absolute',
    marginLeft: -8,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#18181B',
    borderWidth: 2,
  },
});
