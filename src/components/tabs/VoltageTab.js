import React from 'react';
import {StyleSheet, Switch, Text, View} from 'react-native';
import TopBar from '../common/TopBar';
import {clamp, formatOneDecimal, formatThreeDecimal} from '../../utils/bms';

const renderThreeDecimals = value => (typeof value === 'number' ? `${formatThreeDecimal(value)}V` : '--');

const VoltageTab = ({
  telemetry,
  cellStats,
  isConnected,
  hasTelemetry,
  standardBattery,
  connectionKind,
  connectedDeviceMeta,
  onChargeSwitchChange,
  onDischargeSwitchChange,
}) => {
  const staticModeNote = connectedDeviceMeta?.isStatic ? (
    <View style={styles.modeCard}>
      <Text style={styles.modeTitle}>Static BMS Demo Mode</Text>
      <Text style={styles.modeBody}>
        Cell voltages below are simulated preview values for testing the UI flow.
      </Text>
    </View>
  ) : null;

  if (!isConnected) {
    return (
      <>
        <TopBar title="Cell Voltage" centered />
        {staticModeNote}
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No battery connected</Text>
          <Text style={styles.emptyBody}>Connect to a battery to view cell voltages.</Text>
        </View>
      </>
    );
  }

  if (!hasTelemetry) {
    if (connectionKind === 'standard') {
      return (
        <>
          <TopBar title="Cell Voltage" centered />
          {staticModeNote}
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Cell voltage not available</Text>
            <Text style={styles.emptyBody}>
              Standard BLE battery service usually exposes only battery percentage, not per-cell
              voltage.
            </Text>
            <Text style={styles.emptyBody}>
              Battery: {typeof standardBattery?.percentage === 'number' ? `${standardBattery.percentage}%` : '--'}
            </Text>
            <Text style={styles.emptyBody}>
              Estimated voltage:{' '}
              {typeof standardBattery?.estimatedVoltageV === 'number'
                ? `${standardBattery.estimatedVoltageV.toFixed(2)}V`
                : '--'}
            </Text>
            <Text style={styles.emptyBody}>
              Expected full charge:{' '}
              {typeof standardBattery?.expectedToFullMinutes === 'number'
                ? `${standardBattery.expectedToFullMinutes} min`
                : '--'}
            </Text>
          </View>
        </>
      );
    }

    return (
      <>
        <TopBar title="Cell Voltage" centered />
        {staticModeNote}
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Waiting for cell data</Text>
          <Text style={styles.emptyBody}>Connected successfully. Reading cell voltages...</Text>
        </View>
      </>
    );
  }

  return (
    <>
      <TopBar title="Cell Voltage" centered />
      {staticModeNote}

      <View style={styles.topStatsRow}>
        <View style={styles.topStatCard}>
          <Text style={styles.topStatLabel}>HI</Text>
          <Text style={styles.topStatValue}>{renderThreeDecimals(cellStats.high)}</Text>
        </View>
        <View style={styles.topStatCard}>
          <Text style={styles.topStatLabel}>LO</Text>
          <Text style={styles.topStatValue}>{renderThreeDecimals(cellStats.low)}</Text>
        </View>
        <View style={styles.topStatCard}>
          <Text style={styles.topStatLabel}>DIF</Text>
          <Text style={styles.topStatValue}>{renderThreeDecimals(cellStats.diff)}</Text>
        </View>
        <View style={styles.topStatCard}>
          <Text style={styles.topStatLabel}>AVE</Text>
          <Text style={styles.topStatValue}>
            {typeof cellStats.average === 'number' ? `${formatOneDecimal(cellStats.average)}V` : '--'}
          </Text>
        </View>
      </View>

      <View style={styles.cellsGrid}>
        {telemetry.cells.map((value, index) => {
          const fill = clamp((value / (cellStats.high || 1)) * 100, 4, 96);
          return (
            <View key={`cell-${index}`} style={styles.cellItem}>
              <View style={styles.cellBody}>
                <View style={[styles.cellFill, {height: `${fill}%`}]} />
                <Text style={styles.cellVolt}>{formatThreeDecimal(value)}V</Text>
              </View>
              <Text style={styles.cellName}>Cell {index + 1}</Text>
            </View>
          );
        })}
      </View>

      <View style={styles.switchCard}>
        <Text style={styles.switchCardLabel}>Charge Switch</Text>
        <View style={styles.switchActionWrap}>
          <Text style={styles.switchCardValue}>{telemetry.chargeSwitchOn ? 'ON' : 'OFF'}</Text>
          <Switch
            trackColor={{false: '#3A5A4A', true: '#8FFF71'}}
            thumbColor={telemetry.chargeSwitchOn ? '#0A130F' : '#D5FFE3'}
            onValueChange={onChargeSwitchChange}
            value={Boolean(telemetry.chargeSwitchOn)}
          />
        </View>
      </View>
      <View style={styles.switchCard}>
        <Text style={styles.switchCardLabel}>Discharge Switch</Text>
        <View style={styles.switchActionWrap}>
          <Text style={styles.switchCardValue}>{telemetry.dischargeSwitchOn ? 'ON' : 'OFF'}</Text>
          <Switch
            trackColor={{false: '#3A5A4A', true: '#8FFF71'}}
            thumbColor={telemetry.dischargeSwitchOn ? '#0A130F' : '#D5FFE3'}
            onValueChange={onDischargeSwitchChange}
            value={Boolean(telemetry.dischargeSwitchOn)}
          />
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  topStatsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  topStatCard: {
    flex: 1,
    backgroundColor: '#0D1814',
    borderWidth: 1,
    borderColor: '#1E3B2F',
    borderRadius: 14,
    paddingVertical: 9,
    alignItems: 'center',
    gap: 2,
  },
  topStatLabel: {
    fontSize: 13,
    color: '#79BC93',
    fontWeight: '700',
  },
  topStatValue: {
    fontSize: 13,
    color: '#DBFFE7',
    fontWeight: '800',
  },
  cellsGrid: {
    backgroundColor: '#0B1612',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E3B2F',
    padding: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  cellItem: {
    width: '23%',
    alignItems: 'center',
    gap: 4,
  },
  cellBody: {
    width: '100%',
    height: 74,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2A5442',
    backgroundColor: '#0F1E18',
    overflow: 'hidden',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  cellFill: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: '#7BFF5B',
  },
  cellVolt: {
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '700',
    marginBottom: 6,
  },
  cellName: {
    fontSize: 13,
    color: '#7BBD94',
    fontWeight: '600',
  },
  switchCard: {
    backgroundColor: '#0B1612',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E3B2F',
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  switchCardLabel: {
    fontSize: 18,
    color: '#D5FFE3',
    fontWeight: '700',
  },
  switchCardValue: {
    fontSize: 18,
    color: '#9EFF7B',
    fontWeight: '800',
  },
  switchActionWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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

export default VoltageTab;
