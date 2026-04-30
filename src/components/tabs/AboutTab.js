import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import TopBar from '../common/TopBar';

const AboutTab = ({telemetry, protocolTemplate, isConnected, connectedDeviceMeta}) => (
  <>
    <TopBar title="About" centered />

    {!isConnected ? (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>No battery connected</Text>
        <Text style={styles.emptyBody}>Connect a battery to view firmware and hardware details.</Text>
      </View>
    ) : null}
    {connectedDeviceMeta?.isStatic ? (
      <View style={styles.modeCard}>
        <Text style={styles.modeTitle}>Static BMS Demo Mode</Text>
        <Text style={styles.modeBody}>
          Showing simulated BMS telemetry for UI testing. Connect a real BMS device for live values.
        </Text>
      </View>
    ) : null}

    <View style={styles.logoWrap}>
      <Text style={styles.logoText}>TRONTEK</Text>
      <Text style={styles.logoSubText}>LITHIUM FERRO</Text>
    </View>

    <View style={styles.aboutCard}>
      <View style={styles.aboutRow}>
        <Text style={styles.aboutLabel}>History</Text>
        <Text style={styles.aboutArrow}>{'>'}</Text>
      </View>
      <View style={styles.aboutRow}>
        <Text style={styles.aboutLabel}>Serial Number</Text>
        <Text style={styles.aboutValue}>-</Text>
      </View>
      <View style={styles.aboutRow}>
        <Text style={styles.aboutLabel}>Firmware version</Text>
        <Text style={styles.aboutValue}>{telemetry.firmwareVersion}</Text>
      </View>
      <View style={styles.aboutRow}>
        <Text style={styles.aboutLabel}>Official Website</Text>
        <Text style={styles.aboutArrow}>{'>'}</Text>
      </View>
      <View style={styles.aboutRow}>
        <Text style={styles.aboutLabel}>Hardware version</Text>
        <Text style={styles.aboutValue}>{telemetry.hardwareVersion}</Text>
      </View>
      <View style={styles.aboutRow}>
        <Text style={styles.aboutLabel}>Connection type</Text>
        <Text style={styles.aboutValue}>{connectedDeviceMeta?.isStatic ? 'Static Demo' : 'Live Device'}</Text>
      </View>
    </View>

    <View style={styles.protocolHint}>
      <Text style={styles.protocolHintTitle}>Protocol Ready Hook</Text>
      <Text style={styles.protocolHintBody}>
        {protocolTemplate.protocol} ({protocolTemplate.transport}){'\n'}
        Realtime: {protocolTemplate.requestRealtimeFrame}
        {'\n'}
        CellVolt: {protocolTemplate.requestCellVoltagesFrame}
        {'\n'}
        SOC: {protocolTemplate.requestSocFrame}
        {'\n'}
        Parser: {protocolTemplate.parseRealtimeResponse}
      </Text>
      <Text style={styles.protocolHintBody}>
        Supported now: `Generic BLE` and `JBD/JK` parser logic. Others stay pending until full
        command maps are finalized.
      </Text>
    </View>
  </>
);

const styles = StyleSheet.create({
  logoWrap: {
    alignItems: 'center',
    marginVertical: 12,
    gap: 6,
  },
  logoText: {
    color: '#9EFF7A',
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 1,
  },
  logoSubText: {
    color: '#87C79C',
    fontSize: 17,
    fontWeight: '800',
  },
  aboutCard: {
    backgroundColor: '#0C1713',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1F3D30',
    overflow: 'hidden',
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1B352A',
  },
  aboutLabel: {
    color: '#A2DCB6',
    fontSize: 16,
    fontWeight: '600',
  },
  aboutValue: {
    color: '#CFFFD9',
    fontSize: 16,
    fontWeight: '700',
  },
  aboutArrow: {
    color: '#7AB891',
    fontSize: 18,
    fontWeight: '700',
  },
  protocolHint: {
    backgroundColor: '#10201A',
    borderWidth: 1,
    borderColor: '#1F3D30',
    borderRadius: 12,
    padding: 10,
  },
  protocolHintTitle: {
    color: '#C9FFD5',
    fontSize: 14,
    fontWeight: '700',
  },
  protocolHintBody: {
    marginTop: 4,
    color: '#7DBB93',
    fontSize: 12,
    lineHeight: 17,
  },
  emptyCard: {
    backgroundColor: '#0C1713',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1F3D30',
    paddingHorizontal: 16,
    paddingVertical: 20,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 18,
    color: '#C7FFD4',
    fontWeight: '800',
  },
  emptyBody: {
    fontSize: 14,
    color: '#7BB891',
    lineHeight: 20,
  },
  modeCard: {
    backgroundColor: '#10201A',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2D5B47',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  modeTitle: {
    fontSize: 13,
    color: '#A7FF8A',
    fontWeight: '800',
  },
  modeBody: {
    fontSize: 12,
    lineHeight: 18,
    color: '#86C89E',
  },
});

export default AboutTab;
