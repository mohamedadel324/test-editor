import React, { useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import type { CurvePoint } from '../types/editor';
import { evaluateCurveLut } from '../utils/spline';

type ChannelKey = 'rgb' | 'red' | 'green' | 'blue';

interface MobileToneCurveProps {
  curveRgb: CurvePoint[];
  curveRed: CurvePoint[];
  curveGreen: CurvePoint[];
  curveBlue: CurvePoint[];
  onChange: (ch: ChannelKey, pts: CurvePoint[]) => void;
  onCommit: (ch: ChannelKey, pts: CurvePoint[]) => void;
}

const COLORS: Record<ChannelKey, string> = {
  rgb: '#F4F4F5',
  red: '#EF4444',
  green: '#22C55E',
  blue: '#3B82F6',
};

export const MobileToneCurve: React.FC<MobileToneCurveProps> = ({
  curveRgb,
  curveRed,
  curveGreen,
  curveBlue,
  onChange,
  onCommit,
}) => {
  const [channel, setChannel] = useState<ChannelKey>('rgb');
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const size = 180;

  const activePoints =
    channel === 'rgb'
      ? curveRgb
      : channel === 'red'
      ? curveRed
      : channel === 'green'
      ? curveGreen
      : curveBlue;

  const activeRef = useRef({ channel, activePoints, dragIdx });
  activeRef.current = { channel, activePoints, dragIdx };

  const curvePath = useMemo(() => {
    const lut = evaluateCurveLut(activePoints);
    let d = '';
    for (let i = 0; i < 256; i += 4) {
      const x = (i / 255) * size;
      const y = (1 - lut[i] / 255) * size;
      d += `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)} `;
    }
    return d;
  }, [activePoints]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const { locationX, locationY } = evt.nativeEvent;
        const x = Math.max(0, Math.min(1, locationX / size));
        const y = Math.max(0, Math.min(1, 1 - locationY / size));
        const pts = activeRef.current.activePoints;
        const hit = pts.findIndex((p) => Math.hypot(p.x - x, p.y - y) < 0.1);
        if (hit !== -1) {
          setDragIdx(hit);
        } else {
          const next = [...pts, { x, y }].sort((a, b) => a.x - b.x);
          const idx = next.findIndex((p) => p.x === x && p.y === y);
          setDragIdx(idx);
          onChange(activeRef.current.channel, next);
        }
      },
      onPanResponderMove: (evt) => {
        const idx = activeRef.current.dragIdx;
        if (idx === null) return;
        const { locationX, locationY } = evt.nativeEvent;
        const x = Math.max(0, Math.min(1, locationX / size));
        const y = Math.max(0, Math.min(1, 1 - locationY / size));
        const next = [...activeRef.current.activePoints];
        if (idx === 0) {
          next[0] = { x: 0, y };
        } else if (idx === next.length - 1) {
          next[next.length - 1] = { x: 1, y };
        } else {
          const minX = next[idx - 1].x + 0.03;
          const maxX = next[idx + 1].x - 0.03;
          next[idx] = { x: Math.max(minX, Math.min(maxX, x)), y };
        }
        onChange(activeRef.current.channel, next);
      },
      onPanResponderRelease: () => {
        if (activeRef.current.dragIdx !== null) {
          setDragIdx(null);
          onCommit(activeRef.current.channel, activeRef.current.activePoints);
        }
      },
    })
  ).current;

  return (
    <View style={styles.wrapper}>
      <View style={styles.channelRow}>
        {(['rgb', 'red', 'green', 'blue'] as ChannelKey[]).map((ch) => (
          <TouchableOpacity
            key={ch}
            style={[styles.chBtn, channel === ch && styles.chBtnActive]}
            onPress={() => setChannel(ch)}
          >
            <View style={[styles.chDot, { backgroundColor: COLORS[ch] }]} />
            <Text style={[styles.chText, channel === ch && { color: '#FFF' }]}>
              {ch.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          style={styles.resetBtn}
          onPress={() => {
            const def = [{ x: 0, y: 0 }, { x: 1, y: 1 }];
            onChange(channel, def);
            onCommit(channel, def);
          }}
        >
          <Text style={styles.resetText}>Reset</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.svgBox} {...panResponder.panHandlers}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {[0.25, 0.5, 0.75].map((t) => (
            <React.Fragment key={t}>
              <Line x1={t * size} y1={0} x2={t * size} y2={size} stroke="#26262E" strokeWidth={1} />
              <Line x1={0} y1={t * size} x2={size} y2={t * size} stroke="#26262E" strokeWidth={1} />
            </React.Fragment>
          ))}
          <Line
            x1={0}
            y1={size}
            x2={size}
            y2={0}
            stroke="#3F3F46"
            strokeDasharray="4 4"
            strokeWidth={1}
          />
          <Path d={curvePath} fill="none" stroke={COLORS[channel]} strokeWidth={2.2} />
          {activePoints.map((pt, i) => (
            <Circle
              key={i}
              cx={pt.x * size}
              cy={(1 - pt.y) * size}
              r={dragIdx === i ? 7 : 5.5}
              fill="#111114"
              stroke={COLORS[channel]}
              strokeWidth={2}
            />
          ))}
        </Svg>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    gap: 10,
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: '100%',
  },
  chBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#1E1E24',
  },
  chBtnActive: {
    backgroundColor: '#2E2E38',
    borderWidth: 1,
    borderColor: '#52525B',
  },
  chDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  chText: {
    color: '#A1A1AA',
    fontSize: 11,
    fontWeight: '600',
  },
  resetBtn: {
    marginLeft: 'auto',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  resetText: {
    color: '#3B82F6',
    fontSize: 11,
    fontWeight: '600',
  },
  svgBox: {
    width: 180,
    height: 180,
    backgroundColor: '#121216',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#27272E',
    overflow: 'hidden',
  },
});
