import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {formatOneDecimal} from '../../utils/bms';

const DeviceRow = ({device, connected, isConnecting, onPress}) => (
  <View style={styles.deviceCard}>
    <View style={styles.deviceMetaWrap}>
      <Text numberOfLines={1} ellipsizeMode="tail" style={styles.deviceName}>
        {device.name}
      </Text>
      <View style={styles.metaRow}>
        <Text numberOfLines={1} ellipsizeMode="tail" style={styles.deviceInfo}>
          {formatOneDecimal(device.distance)}m MAC:{device.mac}
        </Text>
        {device.isStatic ? (
          <View style={styles.staticBadge}>
            <Text style={styles.staticBadgeText}>STATIC</Text>
          </View>
        ) : null}
      </View>
    </View>
    <Pressable onPress={onPress} style={[styles.connectButton, connected && styles.connectButtonOn]}>
      <Text style={[styles.connectText, connected && styles.connectTextOn]}>
        {isConnecting ? 'WAIT' : connected ? 'ON' : 'OFF'}
      </Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  deviceCard: {
    backgroundColor: '#0D1814',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E3C30',
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  deviceMetaWrap: {
    flex: 1,
    minWidth: 0,
    paddingRight: 6,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#DAFFE8',
    flexShrink: 1,
  },
  deviceInfo: {
    fontSize: 13,
    color: '#78B58F',
    fontWeight: '600',
    flexShrink: 1,
    minWidth: 0,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  staticBadge: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#5FC9FF',
    backgroundColor: '#102332',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  staticBadgeText: {
    color: '#86DCFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  connectButton: {
    width: 82,
    height: 35,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#2A5241',
    backgroundColor: '#10211A',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    flexShrink: 0,
    marginLeft: 8,
    alignSelf: 'center',
  },
  connectButtonOn: {
    borderColor: '#74FD62',
    backgroundColor: '#74FD62',
  },
  connectText: {
    color: '#89D69F',
    fontSize: 14,
    fontWeight: '800',
  },
  connectTextOn: {
    color: '#08120D',
  },
});

export default DeviceRow;
