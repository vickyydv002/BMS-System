import React from 'react';
import {Platform, Pressable, StyleSheet, Switch, Text, TextInput, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import TopBar from '../common/TopBar';
import DeviceRow from '../bluetooth/DeviceRow';

if (typeof Ionicons.loadFont === 'function') {
  Ionicons.loadFont();
}

const BluetoothTab = ({
  bluetoothEnabled,
  searchQuery,
  setSearchQuery,
  isScanning,
  startScan,
  setBluetoothEnabled,
  stopScan,
  onDisconnect,
  protocols,
  selectedProtocol,
  setSelectedProtocol,
  devices,
  connectedDeviceId,
  isConnecting,
  onConnectPress,
  connectionNote,
  frameLogs,
}) => {
  return (
    <>
    <TopBar title="Bluetooth" actionLabel="Sign Out" onAction={onDisconnect} />

    <View style={styles.searchWrap}>
      <TextInput
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search Bluetooth"
        placeholderTextColor="#4F8168"
        style={styles.searchInput}
      />
    </View>

    <View style={styles.centering}>
      <Pressable style={styles.scanCircle} onPress={startScan}>
        <Ionicons name="bluetooth" size={48} color="#8BFF6A" style={styles.scanIcon} />
      </Pressable>
      <Text style={styles.scanText}>{isScanning ? 'Searching.....' : 'Tap to Scan'}</Text>
    </View>

    <View style={styles.switchRow}>
      <Text style={styles.switchLabel}>Bluetooth power</Text>
      <Switch
        value={bluetoothEnabled}
        onValueChange={value => {
          setBluetoothEnabled(value);
          if (!value) {
            onDisconnect();
            stopScan();
          }
        }}
        trackColor={{false: '#254636', true: '#6FFF5E'}}
        thumbColor={bluetoothEnabled ? '#09140F' : '#93CDA8'}
      />
    </View>

    <View style={styles.protocolRow}>
      {protocols.map(protocol => {
        const active = protocol === selectedProtocol;
        return (
          <Pressable
            key={protocol}
            onPress={() => setSelectedProtocol(protocol)}
            style={[styles.protocolPill, active && styles.protocolPillActive]}>
            <Text style={[styles.protocolPillText, active && styles.protocolPillTextActive]}>
              {protocol}
            </Text>
          </Pressable>
        );
      })}
    </View>

    {devices.map(device => (
      <DeviceRow
        key={device.id}
        device={device}
        connected={connectedDeviceId === device.id}
        isConnecting={isConnecting}
        onPress={() => onConnectPress(device)}
      />
    ))}

    <Text style={styles.noteText}>{connectionNote}</Text>

    <View style={styles.debugCard}>
      <Text style={styles.debugTitle}>Raw Frame Log</Text>
      {frameLogs.length ? (
        frameLogs.map(item => (
          <View key={item.id} style={styles.debugRow}>
            <Text style={styles.debugMeta}>
              {item.time} | {item.direction} | {item.protocol || '--'} |{' '}
              {item.parsed === null ? 'n/a' : item.parsed ? 'parsed' : 'unparsed'}
              {item.error ? ` | ${item.error}` : ''}
            </Text>
            <Text style={styles.debugFrame}>{item.frame || '--'}</Text>
          </View>
        ))
      ) : (
        <Text style={styles.debugEmpty}>No frames yet. Connect battery to start logging.</Text>
      )}
    </View>
  </>
  );
};

const styles = StyleSheet.create({
  searchWrap: {
    backgroundColor: '#0D1814',
    borderWidth: 1,
    borderColor: '#1F3D30',
    borderRadius: 26,
    paddingHorizontal: 14,
  },
  searchInput: {
    height: 48,
    color: '#D7FFE5',
    fontSize: 16,
  },
  centering: {
    alignItems: 'center',
    marginVertical: 8,
  },
  scanCircle: {
    width: 156,
    height: 156,
    borderRadius: 78,
    backgroundColor: '#0B1713',
    borderWidth: 2,
    borderColor: '#71F85F',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#76FF63',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 5,
  },
  scanIcon: {
    lineHeight: 42,
  },
  scanText: {
    marginTop: 12,
    fontSize: 34,
    color: '#A7FF87',
    fontWeight: '700',
  },
  switchRow: {
    backgroundColor: '#0D1814',
    borderColor: '#1F3D30',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#95D6AE',
  },
  protocolRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  protocolPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: '#10201A',
    borderWidth: 1,
    borderColor: '#1D3A2E',
  },
  protocolPillActive: {
    backgroundColor: '#7BFF5B',
    borderColor: '#7BFF5B',
  },
  protocolPillText: {
    fontSize: 13,
    color: '#7FC29B',
    fontWeight: '600',
  },
  protocolPillTextActive: {
    color: '#08130E',
    fontWeight: '700',
  },
  noteText: {
    marginTop: 4,
    color: '#78B68F',
    fontSize: 13,
    lineHeight: 18,
  },
  debugCard: {
    marginTop: 6,
    backgroundColor: '#0C1713',
    borderWidth: 1,
    borderColor: '#1F3D30',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 8,
  },
  debugTitle: {
    color: '#9FFF7E',
    fontSize: 13,
    fontWeight: '700',
  },
  debugRow: {
    borderTopWidth: 1,
    borderTopColor: '#1C382D',
    paddingTop: 8,
    gap: 4,
  },
  debugMeta: {
    color: '#75AA89',
    fontSize: 11,
  },
  debugFrame: {
    color: '#D8FFE6',
    fontSize: 11,
    fontFamily: Platform.select({ios: 'Menlo', android: 'monospace', default: 'monospace'}),
  },
  debugEmpty: {
    color: '#6EA884',
    fontSize: 12,
  },
});

export default BluetoothTab;
