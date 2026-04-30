import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

const AppHeader = () => (
  <View style={styles.wrapper}>
    <View style={styles.topRow}>
      <Text style={styles.brand}>BMS KINETIC</Text>
      <View style={styles.statusPill}>
        <View style={styles.statusDot} />
        <Text style={styles.statusPillText}>SYSTEM LIVE</Text>
      </View>
    </View>
    <Text style={styles.title}>Battery Command Dashboard</Text>
    <Text style={styles.subtitle}>
      Real-time battery diagnostics, protocol setup, and Bluetooth link control.
    </Text>
  </View>
);

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 6,
    backgroundColor: '#0a1116',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1d2b24',
    gap: 9,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    color: '#7efd6f',
    fontSize: 12,
    letterSpacing: 1,
    fontWeight: '800',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0f1c14',
    borderWidth: 1,
    borderColor: '#2d4d38',
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 6,
    backgroundColor: '#7efd6f',
  },
  statusPillText: {
    color: '#9ad6a0',
    fontSize: 10,
    letterSpacing: 0.8,
    fontWeight: '800',
  },
  title: {
    color: '#eaf6ef',
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 30,
  },
  subtitle: {
    color: '#8cae97',
    fontSize: 13,
    lineHeight: 18,
  },
});

export default AppHeader;
