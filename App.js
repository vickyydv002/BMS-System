import React, {useMemo, useState} from 'react';
import {ScrollView, StatusBar, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import BottomTabBar from './src/components/common/BottomTabBar';
import AboutTab from './src/components/tabs/AboutTab';
import BluetoothTab from './src/components/tabs/BluetoothTab';
import DataTab from './src/components/tabs/DataTab';
import VoltageTab from './src/components/tabs/VoltageTab';
import {getCellStats, getProtocolCommandTemplate, getSocStatus, PROTOCOLS, TABS} from './src/utils/bms';
import useBluetoothManager, {EMPTY_TELEMETRY} from './src/bluetooth/useBluetoothManager';

const App = () => {
  const [activeTab, setActiveTab] = useState('Data');
  const [bluetoothEnabled, setBluetoothEnabled] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProtocol, setSelectedProtocol] = useState(PROTOCOLS[0]);
  const {
    isScanning,
    isConnecting,
    connectedDeviceId,
    connectionNote,
    availableDevices,
    telemetry,
    standardBattery,
    connectionKind,
    connectedDeviceMeta,
    frameLogs,
    setChargeSwitchOn,
    setDischargeSwitchOn,
    startScan,
    stopScan,
    onConnectPress,
    disconnectDevice,
  } = useBluetoothManager({bluetoothEnabled, selectedProtocol});

  const activeTelemetry = telemetry || EMPTY_TELEMETRY;
  const cellStats = useMemo(() => getCellStats(activeTelemetry.cells), [activeTelemetry.cells]);
  const socStatus = useMemo(
    () => getSocStatus(typeof activeTelemetry.soc === 'number' ? activeTelemetry.soc : 0),
    [activeTelemetry.soc],
  );
  const protocolTemplate = useMemo(
    () => getProtocolCommandTemplate(selectedProtocol),
    [selectedProtocol],
  );

  const filteredDevices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return availableDevices;
    }
    return availableDevices.filter(
      item =>
        item.name.toLowerCase().includes(query) ||
        item.mac.toLowerCase().includes(query),
    );
  }, [availableDevices, searchQuery]);

  const renderTabContent = () => {
    if (activeTab === 'Bluetooth') {
      return (
        <BluetoothTab
          bluetoothEnabled={bluetoothEnabled}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          isScanning={isScanning}
          startScan={startScan}
          setBluetoothEnabled={setBluetoothEnabled}
          stopScan={stopScan}
          onDisconnect={disconnectDevice}
          protocols={PROTOCOLS}
          selectedProtocol={selectedProtocol}
          setSelectedProtocol={setSelectedProtocol}
          devices={filteredDevices}
          connectedDeviceId={connectedDeviceId}
          isConnecting={isConnecting}
          onConnectPress={onConnectPress}
          connectionNote={connectionNote}
          frameLogs={frameLogs}
        />
      );
    }
    if (activeTab === 'Voltage') {
      return (
        <VoltageTab
          telemetry={activeTelemetry}
          cellStats={cellStats}
          isConnected={Boolean(connectedDeviceId)}
          hasTelemetry={Boolean(telemetry)}
          standardBattery={standardBattery}
          connectionKind={connectionKind}
          connectedDeviceMeta={connectedDeviceMeta}
          onChargeSwitchChange={setChargeSwitchOn}
          onDischargeSwitchChange={setDischargeSwitchOn}
        />
      );
    }
    if (activeTab === 'About') {
      return (
        <AboutTab
          telemetry={activeTelemetry}
          protocolTemplate={protocolTemplate}
          isConnected={Boolean(connectedDeviceId)}
          connectedDeviceMeta={connectedDeviceMeta}
        />
      );
    }
    return (
      <DataTab
        telemetry={activeTelemetry}
        socStatus={socStatus}
        isConnected={Boolean(connectedDeviceId)}
        hasTelemetry={Boolean(telemetry)}
        standardBattery={standardBattery}
        connectionKind={connectionKind}
        connectedDeviceMeta={connectedDeviceMeta}
      />
    );
  };

  const screenContent = (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#040A08" />

      <View style={styles.contentWrap}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {renderTabContent()}
        </ScrollView>
      </View>

      <BottomTabBar tabs={TABS} activeTab={activeTab} onTabPress={setActiveTab} />
    </>
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
      <View style={styles.appGradient}>
        {screenContent}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#040A08',
  },
  appGradient: {
    flex: 1,
    backgroundColor: '#040A08',
  },
  contentWrap: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 12,
  },
});

export default App;
