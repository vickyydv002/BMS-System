import React from 'react';
import {StyleSheet, View} from 'react-native';

const TOP_COLOR = '#ACFF89';
const BOTTOM_COLOR = '#59D94E';
const TOTAL_STEPS = 28;

const hexToRgb = hex => {
  const value = hex.replace('#', '');
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  };
};

const rgbToHex = ({r, g, b}) =>
  `#${[r, g, b]
    .map(channel => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0'))
    .join('')}`;

const interpolateColor = (startHex, endHex, amount) => {
  const start = hexToRgb(startHex);
  const end = hexToRgb(endHex);
  return rgbToHex({
    r: start.r + (end.r - start.r) * amount,
    g: start.g + (end.g - start.g) * amount,
    b: start.b + (end.b - start.b) * amount,
  });
};

const buildColorRange = (startHex, endHex, steps) =>
  Array.from({length: steps}, (_, index) =>
    interpolateColor(startHex, endHex, steps === 1 ? 0 : index / (steps - 1)),
  );

const GRADIENT_COLORS = buildColorRange(TOP_COLOR, BOTTOM_COLOR, TOTAL_STEPS);

const TricolorGradient = ({style, children}) => (
  <View style={[styles.container, style]}>
    <View pointerEvents="none" style={styles.gradientWrap}>
      {GRADIENT_COLORS.map((color, index) => (
        <View key={`${color}-${index}`} style={[styles.segment, {backgroundColor: color}]} />
      ))}
    </View>
    {children}
  </View>
);

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
  },
  gradientWrap: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'column',
  },
  segment: {
    flex: 1,
  },
});

export default TricolorGradient;
