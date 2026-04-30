import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import PrimaryButton from './PrimaryButton';

const BluetoothConnectCard = ({
  bluetoothEnabled,
  connected,
  connecting,
  deviceName,
  selectedProtocol,
  connectionNote,
  showDevicePage,
  isScanning,
  availableDevices,
  selectedDeviceId,
  onToggleBluetooth,
  onDeviceNameChange,
  onProtocolChange,
  onConnectPress,
  onOpenDevicePage,
  onCloseDevicePage,
  onRefreshDevices,
  onSelectDevice,
}) => {
  const protocolOptions = ['Generic BLE', 'JK BMS', 'Daly', 'JBD/LLT', 'Seplos'];
  let connectLabel = 'Connect Device';
  if (connecting) {
    connectLabel = 'Connecting...';
  } else if (connected) {
    connectLabel = 'Disconnect';
  }
  let connectionStatus = 'Not connected';
  if (connecting) {
    connectionStatus = 'Connecting...';
  } else if (connected) {
    connectionStatus = 'Connected';
  }
  const selectedCountLabel = `${availableDevices.length} device${
    availableDevices.length === 1 ? '' : 's'
  } found`;

  return (
    <View style={styles.wrapper}>
      <Text style={styles.title}>Bluetooth Connection</Text>
      <Text style={styles.subtitle}>
        Select your BMS module and create a stable BLE connection.
      </Text>

      <View style={styles.row}>
        <View style={styles.statusTextWrap}>
          <Text style={styles.label}>Bluetooth</Text>
          <Text style={styles.helperText}>
            {bluetoothEnabled ? 'Enabled' : 'Disabled'}
          </Text>
        </View>
        <Switch
          value={bluetoothEnabled}
          onValueChange={onToggleBluetooth}
          thumbColor={bluetoothEnabled ? '#7efd6f' : '#b7c5ba'}
          trackColor={{false: '#33423a', true: '#25492f'}}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Device Name</Text>
        <TextInput
          value={deviceName}
          onChangeText={onDeviceNameChange}
          placeholder="Ex: BMS Smart Pack"
          placeholderTextColor="#7f91b8"
          editable={!connecting}
          style={styles.input}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Protocol</Text>
        <View style={styles.protocolList}>
          {protocolOptions.map(protocol => {
            const isActive = selectedProtocol === protocol;
            return (
              <Pressable
                key={protocol}
                style={({pressed}) => [
                  styles.protocolChip,
                  isActive && styles.protocolChipActive,
                  pressed && styles.protocolChipPressed,
                ]}
                onPress={() => onProtocolChange(protocol)}
                disabled={connecting}>
                <Text
                  style={[
                    styles.protocolChipText,
                    isActive && styles.protocolChipTextActive,
                  ]}>
                  {protocol}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.row}>
        <View style={styles.statusTextWrap}>
          <Text style={styles.label}>Connection Status</Text>
          <Text style={[styles.connectionState, connected && styles.connectedText]}>
            {connectionStatus}
          </Text>
          <Text style={styles.noteText}>{connectionNote}</Text>
        </View>
      </View>

      <Pressable
        style={({pressed}) => [styles.pageButton, pressed && styles.pageButtonPressed]}
        onPress={onOpenDevicePage}
        disabled={!bluetoothEnabled}>
        <Text style={styles.pageButtonText}>
          Open Bluetooth Devices ({selectedCountLabel})
        </Text>
      </Pressable>

      <PrimaryButton
        label={connectLabel}
        onPress={onConnectPress}
        disabled={!bluetoothEnabled || connecting || !deviceName.trim()}
        variant={connected ? 'secondary' : 'primary'}
      />

      <Modal
        visible={showDevicePage}
        transparent
        animationType="slide"
        onRequestClose={onCloseDevicePage}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Available Bluetooth Devices</Text>
            <Text style={styles.modalSubtitle}>
              {isScanning ? 'Scanning nearby devices...' : 'Tap a device to select it'}
            </Text>

            <ScrollView style={styles.devicesList} contentContainerStyle={styles.listContent}>
              {availableDevices.map(device => {
                const isSelected = selectedDeviceId === device.id;
                return (
                  <Pressable
                    key={device.id}
                    style={({pressed}) => [
                      styles.deviceRow,
                      isSelected && styles.deviceRowSelected,
                      pressed && styles.deviceRowPressed,
                    ]}
                    onPress={() => onSelectDevice(device)}>
                    <Text style={styles.deviceName}>{device.name}</Text>
                    <Text style={styles.deviceMeta}>
                      {device.rssi === null ? 'RSSI: --' : `RSSI: ${device.rssi}`}
                    </Text>
                  </Pressable>
                );
              })}

              {!availableDevices.length ? (
                <Text style={styles.emptyState}>
                  No devices found yet. Keep Bluetooth ON and tap Refresh.
                </Text>
              ) : null}
            </ScrollView>

            <View style={styles.modalActionsRow}>
              <Pressable
                style={({pressed}) => [
                  styles.modalButton,
                  styles.modalButtonSecondary,
                  pressed && styles.modalButtonPressed,
                ]}
                onPress={onCloseDevicePage}>
                <Text style={styles.modalButtonSecondaryText}>Close</Text>
              </Pressable>
              <Pressable
                style={({pressed}) => [
                  styles.modalButton,
                  styles.modalButtonPrimary,
                  pressed && styles.modalButtonPressed,
                ]}
                onPress={onRefreshDevices}>
                <Text style={styles.modalButtonPrimaryText}>
                  {isScanning ? 'Scanning...' : 'Refresh'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: '#0b1218',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1d2b24',
    gap: 12,
  },
  title: {
    color: '#e5f6e8',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  subtitle: {
    color: '#86a792',
    fontSize: 12,
    lineHeight: 17,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  field: {
    gap: 8,
  },
  statusTextWrap: {
    flex: 1,
    gap: 4,
  },
  label: {
    color: '#9ec8aa',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  helperText: {
    color: '#8db497',
    fontSize: 12,
  },
  input: {
    height: 46,
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#294038',
    backgroundColor: '#071015',
    color: '#e4f9ea',
    fontSize: 15,
  },
  protocolList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  protocolChip: {
    borderWidth: 1,
    borderColor: '#294038',
    backgroundColor: '#071015',
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  protocolChipActive: {
    borderColor: '#67f55f',
    backgroundColor: '#102315',
  },
  protocolChipPressed: {
    opacity: 0.85,
  },
  protocolChipText: {
    color: '#b3d9bb',
    fontSize: 12,
    fontWeight: '700',
  },
  protocolChipTextActive: {
    color: '#67f55f',
  },
  connectionState: {
    color: '#ffe48d',
    fontSize: 14,
    fontWeight: '800',
  },
  connectedText: {
    color: '#44d18f',
  },
  noteText: {
    color: '#8db497',
    fontSize: 12,
    lineHeight: 18,
  },
  pageButton: {
    backgroundColor: '#0f1d14',
    borderWidth: 1,
    borderColor: '#2e5039',
    borderRadius: 12,
    height: 46,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  pageButtonPressed: {
    opacity: 0.85,
  },
  pageButtonText: {
    color: '#c8e7cf',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 7, 20, 0.7)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#0b1218',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderColor: '#1d2b24',
    gap: 10,
    minHeight: 380,
  },
  modalTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
  },
  modalSubtitle: {
    color: '#8db497',
    fontSize: 12,
  },
  devicesList: {
    maxHeight: 310,
  },
  listContent: {
    gap: 8,
    paddingVertical: 4,
  },
  deviceRow: {
    backgroundColor: '#071015',
    borderWidth: 1,
    borderColor: '#294038',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 2,
  },
  deviceRowSelected: {
    borderColor: '#67f55f',
    backgroundColor: '#102315',
  },
  deviceRowPressed: {
    opacity: 0.85,
  },
  deviceName: {
    color: '#f2f7ff',
    fontSize: 15,
    fontWeight: '700',
  },
  deviceMeta: {
    color: '#84a88e',
    fontSize: 12,
  },
  emptyState: {
    color: '#84a88e',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
  modalActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  modalButton: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  modalButtonPrimary: {
    backgroundColor: '#67f55f',
    borderColor: '#95ff8b',
  },
  modalButtonSecondary: {
    backgroundColor: '#111a17',
    borderColor: '#35543e',
  },
  modalButtonPrimaryText: {
    color: '#06200a',
    fontWeight: '700',
  },
  modalButtonSecondaryText: {
    color: '#b7dcc0',
    fontWeight: '700',
  },
  modalButtonPressed: {
    opacity: 0.9,
  },
});

export default BluetoothConnectCard;
