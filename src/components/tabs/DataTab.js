import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import TopBar from '../common/TopBar';
import {clamp, formatOneDecimal} from '../../utils/bms';

const formatWithUnit = (value, unit, formatter = formatOneDecimal) =>
  typeof value === 'number' ? `${formatter(value)}${unit}` : '--';

const DataTab = ({
  telemetry,
  socStatus,
  isConnected,
  hasTelemetry,
  standardBattery,
  connectionKind,
  connectedDeviceMeta,
}) => {
  const staticModeNote = connectedDeviceMeta?.isStatic ? (
    <View style={styles.modeCard}>
      <Text style={styles.modeTitle}>Static BMS Demo Mode</Text>
      <Text style={styles.modeBody}>
        Showing simulated values. Connect a real BMS device for live telemetry.
      </Text>
    </View>
  ) : null;

  if (!isConnected) {
    return (
      <>
        <TopBar title="Data" centered />
        {staticModeNote}
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No battery connected</Text>
          <Text style={styles.emptyBody}>Connect a battery from the Bluetooth tab to view data.</Text>
        </View>
      </>
    );
  }

  if (standardBattery) {
    return (
      <>
        <TopBar title="Data" centered />
        {staticModeNote}
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Battery Device Status</Text>
          <View style={styles.genericRow}>
            <Text style={styles.genericLabel}>Battery</Text>
            <Text style={styles.genericValue}>{standardBattery.percentage}%</Text>
          </View>
          <View style={styles.genericRow}>
            <Text style={styles.genericLabel}>Charge Status</Text>
            <Text style={styles.genericValue}>{standardBattery.status}</Text>
          </View>
          <View style={styles.genericRow}>
            <Text style={styles.genericLabel}>Estimated voltage</Text>
            <Text style={styles.genericValue}>
              {typeof standardBattery.estimatedVoltageV === 'number'
                ? `${standardBattery.estimatedVoltageV.toFixed(2)}V`
                : '--'}
            </Text>
          </View>
          <View style={styles.genericRow}>
            <Text style={styles.genericLabel}>Temperature</Text>
            <Text style={styles.genericValue}>
              {typeof standardBattery.temperatureC === 'number'
                ? `${standardBattery.temperatureC.toFixed(1)}°C`
                : '--'}
            </Text>
          </View>
          <View style={styles.genericRow}>
            <Text style={styles.genericLabel}>Expected full charge</Text>
            <Text style={styles.genericValue}>
              {typeof standardBattery.expectedToFullMinutes === 'number'
                ? `${standardBattery.expectedToFullMinutes} min`
                : '--'}
            </Text>
          </View>
          <View style={styles.genericRow}>
            <Text style={styles.genericLabel}>Charging speed</Text>
            <Text style={styles.genericValue}>
              {typeof standardBattery.chargingRatePerHour === 'number'
                ? `${standardBattery.chargingRatePerHour}%/h`
                : '--'}
            </Text>
          </View>
          <Text style={styles.emptyBody}>
            Connected device: {standardBattery.deviceName || 'Unknown'}
          </Text>
        </View>
      </>
    );
  }

  if (connectionKind === 'standard') {
    return (
      <>
        <TopBar title="Data" centered />
        {staticModeNote}
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Reading battery status</Text>
          <Text style={styles.emptyBody}>
            Connected to a standard battery device. Waiting for first battery percentage sample...
          </Text>
        </View>
      </>
    );
  }

  if (!hasTelemetry) {
    return (
      <>
        <TopBar title="Data" centered />
        {staticModeNote}
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Waiting for battery data</Text>
          <Text style={styles.emptyBody}>Connected successfully. Reading live telemetry now...</Text>
        </View>
      </>
    );
  }

  const hasSoc = typeof telemetry.soc === 'number';
  const socFill = hasSoc ? clamp(telemetry.soc, 0, 100) : 0;

  return (
    <>
      <TopBar title="Data" centered />
      {staticModeNote}

      <View style={styles.capacityRow}>
        <Text style={styles.capacityLabel}>Capacity</Text>
        <Text style={styles.capacityValue}>
          {typeof telemetry.usedAh === 'number' ? formatOneDecimal(telemetry.usedAh) : '--'}/
          {typeof telemetry.capacityAh === 'number' ? formatOneDecimal(telemetry.capacityAh) : '--'}Ah
        </Text>
      </View>

      <View style={styles.batteryVisualWrap}>
        <View style={styles.batteryCan}>
          <View style={styles.batteryCap} />
          <View style={[styles.batteryFill, {height: `${socFill}%`}]} />
        </View>
      </View>

      <View style={styles.socRow}>
        <Text style={styles.socLabel}>SOC</Text>
        <Text style={styles.socValue}>{hasSoc ? `${Math.round(telemetry.soc)}%` : '--'}</Text>
        <View style={[styles.statusTag, {backgroundColor: socStatus.bg}]}>
          <Text style={[styles.statusTagText, {color: socStatus.color}]}>
            {hasSoc ? socStatus.label : 'Waiting'}
          </Text>
        </View>
      </View>

      <Text style={styles.sectionHeading}>Parameters</Text>

      <View style={styles.parameterMainRow}>
        <View style={styles.parameterLargeCard}>
          <Text style={styles.parameterTitle}>Cell Temp.(Max/Min)</Text>
          <View style={styles.parameterValuesRow}>
            <Text style={styles.parameterBigText}>{formatWithUnit(telemetry.avgTempC, 'C')}</Text>
            <Text style={styles.parameterDivider}>|</Text>
            <Text style={styles.parameterBigText}>{formatWithUnit(telemetry.minTempC, 'C')}</Text>
          </View>
        </View>
        <View style={styles.parameterSmallCard}>
          <Text style={styles.parameterTitle}>MOS Temp</Text>
          <Text style={styles.parameterBigText}>{formatWithUnit(telemetry.mosTempC, 'C')}</Text>
        </View>
      </View>

      <View style={styles.sensorStrip}>
        <Text style={styles.sensorText}>T1:{formatWithUnit(telemetry.avgTempC, 'C')}</Text>
        <Text style={styles.sensorText}>T2:{formatWithUnit(telemetry.minTempC, 'C')}</Text>
        <Text style={styles.sensorText}>T3:{formatWithUnit(telemetry.avgTempC, 'C')}</Text>
      </View>

      <View style={styles.metricRow}>
        <View style={styles.metricCard}>
          <Text style={styles.metricTitle}>Voltage</Text>
          <Text style={styles.metricValue}>{formatWithUnit(telemetry.totalVoltage, 'V')}</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricTitle}>Current</Text>
          <Text style={styles.metricValue}>{formatWithUnit(telemetry.currentA, 'A')}</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricTitle}>Cycles</Text>
          <Text style={styles.metricValue}>{typeof telemetry.cycles === 'number' ? telemetry.cycles : '--'}</Text>
        </View>
      </View>

      <View style={styles.infoCard}>
        <View style={styles.infoLine}>
          <Text style={styles.infoLabel}>Current charging interval</Text>
          <Text style={styles.infoValue}>{formatWithUnit(telemetry.chargeIntervalH, 'h')}</Text>
        </View>
        <View style={styles.infoLine}>
          <Text style={styles.infoLabel}>Maximum charging interval</Text>
          <Text style={styles.infoValue}>{formatWithUnit(telemetry.maxChargeIntervalH, 'h')}</Text>
        </View>
        <View style={styles.infoLine}>
          <Text style={styles.infoLabel}>Remaining charging time</Text>
          <Text style={styles.infoValue}>{formatWithUnit(telemetry.remainingChargeMin, 'min')}</Text>
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  capacityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  capacityLabel: {
    fontSize: 35,
    color: '#79C28E',
    fontWeight: '700',
  },
  capacityValue: {
    fontSize: 35,
    color: '#9FFF7A',
    fontWeight: '800',
  },
  batteryVisualWrap: {
    alignItems: 'center',
    marginVertical: 8,
  },
  batteryCan: {
    width: 116,
    height: 210,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: '#2B5643',
    backgroundColor: '#0D1814',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  batteryCap: {
    position: 'absolute',
    top: -10,
    left: 42,
    width: 30,
    height: 10,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    backgroundColor: '#2A5B45',
  },
  batteryFill: {
    width: '100%',
    backgroundColor: '#7BFF5B',
  },
  socRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  socLabel: {
    fontSize: 30,
    color: '#7FC496',
    fontWeight: '700',
  },
  socValue: {
    fontSize: 44,
    color: '#9FFF7A',
    fontWeight: '900',
  },
  statusTag: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusTagText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sectionHeading: {
    marginTop: 4,
    fontSize: 38,
    color: '#C6FFD3',
    fontWeight: '800',
  },
  parameterMainRow: {
    flexDirection: 'row',
    gap: 10,
  },
  parameterLargeCard: {
    flex: 1,
    backgroundColor: '#0D1814',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1F3D30',
    padding: 12,
    gap: 8,
  },
  parameterSmallCard: {
    width: 122,
    backgroundColor: '#0D1814',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1F3D30',
    padding: 12,
    gap: 8,
  },
  parameterTitle: {
    fontSize: 12,
    color: '#7DBD94',
    fontWeight: '600',
  },
  parameterValuesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  parameterBigText: {
    fontSize: 16,
    color: '#DEFFE9',
    fontWeight: '800',
  },
  parameterDivider: {
    color: '#4B8267',
    fontSize: 18,
    fontWeight: '700',
  },
  sensorStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    backgroundColor: '#0B1612',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1F3D30',
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  sensorText: {
    fontSize: 13,
    color: '#7FBD95',
    fontWeight: '600',
  },
  metricRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#0B1612',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1F3D30',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 6,
  },
  metricTitle: {
    fontSize: 14,
    color: '#74B28A',
    fontWeight: '700',
  },
  metricValue: {
    fontSize: 17,
    color: '#D9FFE5',
    fontWeight: '800',
  },
  infoCard: {
    backgroundColor: '#0D1814',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1F3D30',
    paddingHorizontal: 12,
  },
  infoLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1B352A',
  },
  infoLabel: {
    fontSize: 14,
    color: '#7CBB92',
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 14,
    color: '#D9FFE5',
    fontWeight: '800',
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
  genericRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#10201A',
    borderWidth: 1,
    borderColor: '#1F3D30',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  genericLabel: {
    fontSize: 14,
    color: '#7CBD93',
    fontWeight: '600',
  },
  genericValue: {
    fontSize: 16,
    color: '#DBFFE6',
    fontWeight: '800',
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

export default DataTab;
