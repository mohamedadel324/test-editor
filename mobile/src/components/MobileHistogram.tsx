import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { HistogramData } from '../types/editor';

interface MobileHistogramProps {
  data: HistogramData | null;
}

function buildArea(bins: number[], max: number, w: number, h: number) {
  if (bins.length === 0 || max <= 0) return '';
  let d = `M 0 ${h} `;
  for (let i = 0; i < bins.length; i++) {
    const x = (i / (bins.length - 1)) * w;
    const y = h - Math.min(1, bins[i] / max) * (h - 4);
    d += `L ${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  d += `L ${w} ${h} Z`;
  return d;
}

export const MobileHistogram: React.FC<MobileHistogramProps> = ({ data }) => {
  const w = 150;
  const h = 44;

  const paths = useMemo(() => {
    if (!data) return null;
    return {
      r: buildArea(data.r, data.maxCount, w, h),
      g: buildArea(data.g, data.maxCount, w, h),
      b: buildArea(data.b, data.maxCount, w, h),
      luma: buildArea(data.luma, data.maxCount, w, h),
    };
  }, [data]);

  return (
    <View style={styles.container}>
      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {paths && (
          <>
            <Path d={paths.r} fill="rgba(239, 68, 68, 0.45)" />
            <Path d={paths.g} fill="rgba(34, 197, 94, 0.45)" />
            <Path d={paths.b} fill="rgba(59, 130, 246, 0.45)" />
            <Path d={paths.luma} fill="rgba(244, 244, 245, 0.22)" />
          </>
        )}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(18, 18, 22, 0.85)',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
});
