import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

const BatteryProgress = ({percentage, color}) => (
  <View style={styles.wrapper}>
    <View style={[styles.ringOuter, {borderColor: color}]}>
      <View style={styles.ringInner}>
        <Text style={styles.kicker}>CHARGE LEVEL</Text>
        <View style={styles.valueRow}>
          <Text style={styles.valueText}>{percentage}</Text>
          <Text style={styles.percentText}>%</Text>
        </View>
        <View style={[styles.healthPill, {borderColor: color}]}>
          <Text style={[styles.healthText, {color}]}>HEALTH STATUS</Text>
        </View>
      </View>
    </View>
  </View>
);

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringOuter: {
    width: 228,
    height: 228,
    borderRadius: 228,
    borderWidth: 7,
    padding: 16,
    shadowColor: '#8efe72',
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.26,
    shadowRadius: 12,
    elevation: 4,
  },
  ringInner: {
    flex: 1,
    borderRadius: 180,
    backgroundColor: '#081112',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#20352b',
  },
  kicker: {
    color: '#7a9a85',
    fontSize: 12,
    letterSpacing: 1.4,
    fontWeight: '700',
  },
  valueRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  valueText: {
    color: '#f0fff3',
    fontSize: 58,
    fontWeight: '900',
    letterSpacing: 0.2,
    lineHeight: 62,
    textShadowColor: 'rgba(126, 253, 111, 0.2)',
    textShadowOffset: {width: 0, height: 2},
    textShadowRadius: 10,
  },
  percentText: {
    color: '#bde8be',
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 8,
  },
  healthPill: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 999,
    backgroundColor: '#0f1e14',
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  healthText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
});

export default BatteryProgress;
