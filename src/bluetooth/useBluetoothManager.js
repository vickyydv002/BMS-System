import {useCallback, useEffect, useRef, useState} from 'react';
import {NativeModules, PermissionsAndroid, Platform} from 'react-native';
import {BleManager} from 'react-native-ble-plx';
import {
  buildDefaultTelemetry,
  getNextMockTelemetry,
  getProtocolCommandTemplate,
  parseProtocolFrame,
  toTelemetryPatch,
} from '../utils/bms';

export const EMPTY_TELEMETRY = {
  capacityAh: null,
  usedAh: null,
  soc: null,
  currentA: null,
  totalVoltage: null,
  cycles: null,
  avgTempC: null,
  minTempC: null,
  mosTempC: null,
  t1TempC: null,
  t2TempC: null,
  t3TempC: null,
  chargeIntervalH: null,
  maxChargeIntervalH: null,
  remainingChargeMin: null,
  firmwareVersion: '--',
  hardwareVersion: '--',
  cells: [],
  chargeSwitchOn: false,
  dischargeSwitchOn: false,
};

const BASE64_TABLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const LOG_FRAME_LIMIT = 12;
const BMS_DEVICE_KEYWORDS = [
  'bms',
  'battery',
  'lifepo4',
  'jk',
  'jbd',
  'daly',
  'seplos',
  'xiaoxiang',
  'pace',
  'smart bms',
];
const TELEMETRY_PROTOCOL_CANDIDATES = ['Generic BLE', 'JBD/LLT', 'JK BMS', 'Daly', 'Seplos'];
const STATIC_BMS_DEVICE = {
  id: 'AA:BB:CC:DD:EE:FF',
  name: 'Static BMS Device',
  mac: 'AA:BB:CC:DD:EE:FF',
  distance: 0,
  rssi: null,
  category: 'bms',
  isStatic: true,
};

const hexFrameToBytes = frame => {
  const normalized = frame.replace(/[^a-fA-F0-9]/g, '');
  const bytes = [];
  for (let index = 0; index < normalized.length; index += 2) {
    bytes.push(Number.parseInt(normalized.slice(index, index + 2), 16));
  }
  return bytes;
};

const bytesToHexFrame = bytes =>
  bytes.map(byte => byte.toString(16).toUpperCase().padStart(2, '0')).join(' ');

const isShortUuidMatch = (uuid, shortId) => {
  if (!uuid) {
    return false;
  }
  const normalized = uuid.replace(/-/g, '').toLowerCase();
  const short = shortId.toLowerCase();
  return normalized === short || normalized.startsWith(`0000${short}`) || normalized.endsWith(short);
};

const hasAnyShortUuid = (uuid, shortIds) => shortIds.some(shortId => isShortUuidMatch(uuid, shortId));

const readUInt16BE = (bytes, index) => (bytes[index] << 8) | bytes[index + 1];

const encodeBytesToBase64 = bytes => {
  let output = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index] ?? 0;
    const second = bytes[index + 1] ?? 0;
    const third = bytes[index + 2] ?? 0;
    const chunk = (first << 16) | (second << 8) | third;
    output += BASE64_TABLE[(chunk >> 18) & 0x3f];
    output += BASE64_TABLE[(chunk >> 12) & 0x3f];
    output += index + 1 < bytes.length ? BASE64_TABLE[(chunk >> 6) & 0x3f] : '=';
    output += index + 2 < bytes.length ? BASE64_TABLE[chunk & 0x3f] : '=';
  }
  return output;
};

const decodeBase64ToBytes = value => {
  if (!value) {
    return [];
  }
  const clean = value.replace(/[^A-Za-z0-9+/=]/g, '');
  const bytes = [];
  for (let index = 0; index < clean.length; index += 4) {
    const chunk = clean.slice(index, index + 4);
    const buffer = chunk.split('').map(char => (char === '=' ? 0 : BASE64_TABLE.indexOf(char)));
    if (buffer.some(item => item < 0)) {
      continue;
    }
    const combined = (buffer[0] << 18) | (buffer[1] << 12) | (buffer[2] << 6) | buffer[3];
    bytes.push((combined >> 16) & 0xff);
    if (chunk[2] !== '=') {
      bytes.push((combined >> 8) & 0xff);
    }
    if (chunk[3] !== '=') {
      bytes.push(combined & 0xff);
    }
  }
  return bytes;
};

const isLikelyBmsDevice = name => {
  const normalized = String(name || '').toLowerCase();
  if (!normalized) {
    return false;
  }
  return BMS_DEVICE_KEYWORDS.some(keyword => normalized.includes(keyword));
};

const estimateStandardBatteryVoltage = level => Number((3 + (level / 100) * 1.2).toFixed(2));
const isLikelyHexFrame = frame => {
  if (typeof frame !== 'string') {
    return false;
  }
  const normalized = frame.replace(/\s+/g, '');
  return normalized.length >= 4 && normalized.length % 2 === 0 && /^[a-fA-F0-9]+$/.test(normalized);
};

const isBleDestroyedError = error => {
  const message = String(error?.message || error || '').toLowerCase();
  return (
    message.includes('blemanager was destroyed') ||
    message.includes('manager was destroyed') ||
    message.includes('ble session restarted')
  );
};

const getBluetoothStateNote = state => {
  switch (state) {
    case 'PoweredOn':
      return null;
    case 'PoweredOff':
      return 'Phone Bluetooth is OFF.';
    case 'Unauthorized':
      return 'Bluetooth permission denied by OS. Allow it in Settings.';
    case 'Unsupported':
      return 'Bluetooth LE is not supported on this device.';
    case 'Resetting':
      return 'Bluetooth is resetting. Please try again in a moment.';
    case 'Unknown':
    default:
      return 'Bluetooth state is unavailable right now.';
  }
};

const useBluetoothManager = ({bluetoothEnabled, selectedProtocol}) => {
  const [isScanning, setIsScanning] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectedDeviceId, setConnectedDeviceId] = useState(null);
  const [connectionNote, setConnectionNote] = useState('Ready to scan and connect.');
  const [availableDevices, setAvailableDevices] = useState([STATIC_BMS_DEVICE]);
  const [telemetry, setTelemetry] = useState(null);
  const [standardBattery, setStandardBattery] = useState(null);
  const [connectionKind, setConnectionKind] = useState(null);
  const [frameLogs, setFrameLogs] = useState([]);
  const [bleReady, setBleReady] = useState(false);
  const [connectedDeviceMeta, setConnectedDeviceMeta] = useState(null);

  const setChargeSwitchOn = useCallback(nextValue => {
    setTelemetry(previous => ({
      ...EMPTY_TELEMETRY,
      ...(previous || {}),
      chargeSwitchOn: Boolean(nextValue),
    }));
  }, []);

  const setDischargeSwitchOn = useCallback(nextValue => {
    setTelemetry(previous => ({
      ...EMPTY_TELEMETRY,
      ...(previous || {}),
      dischargeSwitchOn: Boolean(nextValue),
    }));
  }, []);

  const bleManagerRef = useRef(null);
  const bleDestroyedRef = useRef(false);
  const bleSessionRef = useRef(0);
  const scanTimeoutRef = useRef(null);
  const connectedRef = useRef(null);
  const connectedProtocolRef = useRef(null);
  const monitorSubscriptionRef = useRef(null);
  const pollIntervalRef = useRef(null);
  const standardBatteryMonitorRef = useRef(null);
  const standardBatteryPollIntervalRef = useRef(null);
  const staticDemoIntervalRef = useRef(null);
  const staticDemoTickRef = useRef(0);
  const batteryHistoryRef = useRef([]);
  const hasReceivedDataRef = useRef(false);
  const connectionMetaRef = useRef(null);
  const standardBatteryDeviceRef = useRef({name: ''});
  const dataBufferRef = useRef([]);

  const isBleSessionActive = useCallback(
    sessionToken =>
      sessionToken === bleSessionRef.current && !bleDestroyedRef.current && Boolean(bleManagerRef.current),
    [],
  );

  const getBleManagerForSession = useCallback(
    sessionToken => {
      if (!isBleSessionActive(sessionToken)) {
        throw new Error('BLE session restarted.');
      }
      return bleManagerRef.current;
    },
    [isBleSessionActive],
  );

  const stopRealtimeUpdates = useCallback(() => {
    if (monitorSubscriptionRef.current) {
      monitorSubscriptionRef.current.remove();
      monitorSubscriptionRef.current = null;
    }
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    if (standardBatteryMonitorRef.current) {
      standardBatteryMonitorRef.current.remove();
      standardBatteryMonitorRef.current = null;
    }
    if (standardBatteryPollIntervalRef.current) {
      clearInterval(standardBatteryPollIntervalRef.current);
      standardBatteryPollIntervalRef.current = null;
    }
    if (staticDemoIntervalRef.current) {
      clearInterval(staticDemoIntervalRef.current);
      staticDemoIntervalRef.current = null;
    }
    staticDemoTickRef.current = 0;
    connectionMetaRef.current = null;
    batteryHistoryRef.current = [];
    hasReceivedDataRef.current = false;
    dataBufferRef.current = [];
  }, []);

  const appendFrameLog = useCallback(entry => {
    setFrameLogs(prev => {
      const next = [
        {
          id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
          time: new Date().toLocaleTimeString(),
          ...entry,
        },
        ...prev,
      ];
      return next.slice(0, LOG_FRAME_LIMIT);
    });
  }, []);

  useEffect(() => {
    try {
      bleDestroyedRef.current = false;
      bleManagerRef.current = new BleManager();
      bleSessionRef.current += 1;
      setBleReady(true);
      setConnectionNote('BLE service ready. You can scan nearby devices.');
    } catch (error) {
      const hasBleModule = Boolean(NativeModules.BleClientManager);
      if (!hasBleModule) {
        setConnectionNote('BLE module not linked in this build. Run a clean rebuild and reinstall the app.');
      } else {
        setConnectionNote('BLE manager failed to initialize in runtime.');
      }
    }

    return () => {
      bleDestroyedRef.current = true;
      bleSessionRef.current += 1;
      if (scanTimeoutRef.current) {
        clearTimeout(scanTimeoutRef.current);
      }
      const manager = bleManagerRef.current;
      if (manager) {
        stopRealtimeUpdates();
        try {
          manager.stopDeviceScan();
        } catch (error) {
          // Ignore teardown races.
        }
        Promise.resolve(manager.destroy()).catch(() => {
          // Ignore teardown races.
        });
      }
      bleManagerRef.current = null;
    };
  }, [stopRealtimeUpdates]);

  useEffect(() => {
    const previousHandler = global.onunhandledrejection;
    global.onunhandledrejection = event => {
      if (isBleDestroyedError(event?.reason)) {
        if (typeof event?.preventDefault === 'function') {
          event.preventDefault();
        }
        setConnectionNote('BLE session restarted. Please scan again.');
        return;
      }
      if (typeof previousHandler === 'function') {
        previousHandler(event);
      }
    };
    return () => {
      global.onunhandledrejection = previousHandler;
    };
  }, []);

  const stopScan = useCallback(() => {
    const sessionToken = bleSessionRef.current;
    if (isBleSessionActive(sessionToken)) {
      try {
        getBleManagerForSession(sessionToken).stopDeviceScan();
      } catch (error) {
        // Ignore scan stop races.
      }
    }
    if (scanTimeoutRef.current) {
      clearTimeout(scanTimeoutRef.current);
      scanTimeoutRef.current = null;
    }
    setIsScanning(false);
  }, [getBleManagerForSession, isBleSessionActive]);

  const requestBluetoothPermissions = useCallback(async () => {
    if (Platform.OS !== 'android') {
      return true;
    }
    if (Platform.Version >= 31) {
      const result = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ]);
      return (
        result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN] ===
          PermissionsAndroid.RESULTS.GRANTED &&
        result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] ===
          PermissionsAndroid.RESULTS.GRANTED &&
        result[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] ===
          PermissionsAndroid.RESULTS.GRANTED
      );
    }
    const location = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    );
    return location === PermissionsAndroid.RESULTS.GRANTED;
  }, []);

  const writePollFrame = useCallback(
    async (frame, sessionToken) => {
      const manager = getBleManagerForSession(sessionToken);
      const meta = connectionMetaRef.current;
      if (!meta || !frame) {
        return;
      }
      const payloadBase64 = encodeBytesToBase64(hexFrameToBytes(frame));
      if (!payloadBase64) {
        return;
      }
      if (meta.writeWithResponse) {
        await manager.writeCharacteristicWithResponseForDevice(
          meta.deviceId,
          meta.writeServiceUUID,
          meta.writeCharacteristicUUID,
          payloadBase64,
        );
      } else {
        await manager.writeCharacteristicWithoutResponseForDevice(
          meta.deviceId,
          meta.writeServiceUUID,
          meta.writeCharacteristicUUID,
          payloadBase64,
        );
      }
      appendFrameLog({
        direction: 'TX',
        frame,
        protocol: connectedProtocolRef.current,
        parsed: null,
      });
    },
    [appendFrameLog, getBleManagerForSession],
  );

  const applyStandardBatteryLevel = useCallback(level => {
    if (!Number.isInteger(level) || level < 0 || level > 100) {
      return;
    }
    const now = Date.now();
    const history = batteryHistoryRef.current;
    const previous = history[history.length - 1];
    let status = level >= 100 ? 'Full' : 'Unknown';
    let expectedToFullMinutes = null;
    let chargingRatePerHour = null;

    if (previous && now > previous.time) {
      const levelDelta = level - previous.level;
      const hoursDelta = (now - previous.time) / 3600000;
      if (hoursDelta > 0) {
        const ratePerHour = levelDelta / hoursDelta;
        if (Math.abs(ratePerHour) >= 0.1) {
          chargingRatePerHour = Number(Math.abs(ratePerHour).toFixed(2));
          if (ratePerHour > 0) {
            status = 'Charging';
            const remain = 100 - level;
            expectedToFullMinutes = remain > 0 ? Math.round((remain / ratePerHour) * 60) : 0;
          } else {
            status = 'Not charging';
          }
        }
      }
    }

    batteryHistoryRef.current = [...history.slice(-4), {time: now, level}];
    setStandardBattery({
      percentage: level,
      status,
      expectedToFullMinutes:
        Number.isFinite(expectedToFullMinutes) && expectedToFullMinutes !== null
          ? Math.max(0, expectedToFullMinutes)
          : null,
      chargingRatePerHour,
      estimatedVoltageV: estimateStandardBatteryVoltage(level),
      deviceName: standardBatteryDeviceRef.current.name,
      temperatureC: null,
    });
  }, []);

  const applyStandardTemperature = useCallback(tempC => {
    setStandardBattery(prev => {
      if (!prev) return null;
      return {...prev, temperatureC: tempC};
    });
    setTelemetry(prev => {
      if (prev && prev.avgTempC !== null) return prev;
      return {
        ...EMPTY_TELEMETRY,
        ...(prev || {}),
        avgTempC: tempC,
        minTempC: tempC,
        mosTempC: tempC,
      };
    });
  }, []);

  const startStandardBatteryTracking = useCallback(
    async (deviceId, deviceName, sessionToken) => {
      const manager = getBleManagerForSession(sessionToken);
      standardBatteryDeviceRef.current = {
        name: deviceName,
      };

      const services = await manager.servicesForDevice(deviceId);
      const characteristicGroups = await Promise.all(
        services.map(service =>
          manager
            .characteristicsForDevice(deviceId, service.uuid)
            .then(chars => chars.map(char => ({...char, serviceUUID: service.uuid}))),
        ),
      );
      const allChars = characteristicGroups.flat();
      const batteryServiceChars = allChars.filter(char => isShortUuidMatch(char.serviceUUID, '180f'));
      const preferredBatteryChar = batteryServiceChars.find(
        char => isShortUuidMatch(char.uuid, '2a19') && (char.isNotifiable || char.isIndicatable)
      );
      const fallbackBatteryChar =
        batteryServiceChars.find(char => isShortUuidMatch(char.uuid, '2a19')) ||
        batteryServiceChars[0];
      const batteryLevelChar = preferredBatteryChar || fallbackBatteryChar;

      const tempChar = allChars.find(char => isShortUuidMatch(char.uuid, '2a6e'));

      if (!batteryLevelChar && !tempChar) {
        return false;
      }

      const readBatteryLevel = async source => {
        if (!isBleSessionActive(sessionToken) || !batteryLevelChar) {
          return;
        }
        try {
          const characteristic = await manager.readCharacteristicForDevice(
            deviceId,
            batteryLevelChar.serviceUUID,
            batteryLevelChar.uuid,
          );
          const levelBytes = decodeBase64ToBytes(characteristic?.value || '');
          const level = levelBytes[0];
          applyStandardBatteryLevel(level);
          appendFrameLog({
            direction: 'RX',
            frame: `Battery Level (${source}): ${typeof level === 'number' ? level : '--'}%`,
            protocol: 'Standard Battery',
            parsed: typeof level === 'number',
          });
        } catch (error) {
          if (isBleDestroyedError(error) || !isBleSessionActive(sessionToken)) {
            return;
          }
          appendFrameLog({
            direction: 'RX',
            frame: 'Battery Level read failed',
            protocol: 'Standard Battery',
            parsed: false,
          });
        }
      };

      const readTemperature = async source => {
        if (!isBleSessionActive(sessionToken) || !tempChar) {
          return;
        }
        try {
          const characteristic = await manager.readCharacteristicForDevice(
            deviceId,
            tempChar.serviceUUID,
            tempChar.uuid,
          );
          const bytes = decodeBase64ToBytes(characteristic?.value || '');
          if (bytes.length >= 2) {
            const tempX100 = readUInt16BE(bytes, 0);
            const tempC = tempX100 / 100;
            applyStandardTemperature(tempC);
            appendFrameLog({
              direction: 'RX',
              frame: `Temperature (${source}): ${tempC}C`,
              protocol: 'Standard Battery',
              parsed: true,
            });
          }
        } catch (error) {
          // Ignore temp read failures
        }
      };

      await readBatteryLevel('read');
      await readTemperature('read');

      if (batteryLevelChar && (batteryLevelChar.isNotifiable || batteryLevelChar.isIndicatable)) {
        standardBatteryMonitorRef.current = manager.monitorCharacteristicForDevice(
          deviceId,
          batteryLevelChar.serviceUUID,
          batteryLevelChar.uuid,
          (error, characteristic) => {
            if (!isBleSessionActive(sessionToken) || error) {
              return;
            }
            const levelBytes = decodeBase64ToBytes(characteristic?.value || '');
            const level = levelBytes[0];
            applyStandardBatteryLevel(level);
            appendFrameLog({
              direction: 'RX',
              frame: `Battery Level (notify): ${typeof level === 'number' ? level : '--'}%`,
              protocol: 'Standard Battery',
              parsed: typeof level === 'number',
            });
          },
        );
      }

      standardBatteryPollIntervalRef.current = setInterval(() => {
        readBatteryLevel('poll').catch(() => {});
        readTemperature('poll').catch(() => {});
      }, 15000);
      return true;
    },
    [
      appendFrameLog,
      applyStandardBatteryLevel,
      applyStandardTemperature,
      getBleManagerForSession,
      isBleSessionActive,
    ],
  );

  const startTelemetryStream = useCallback(
    async (deviceId, protocol, sessionToken) => {
      const manager = getBleManagerForSession(sessionToken);
      const services = await manager.servicesForDevice(deviceId);
      const characteristicGroups = await Promise.all(
        services.map(service =>
          manager
            .characteristicsForDevice(deviceId, service.uuid)
            .then(chars => chars.map(char => ({...char, serviceUUID: service.uuid}))),
        ),
      );
      const allChars = characteristicGroups.flat();
      const groupedByService = allChars.reduce((acc, char) => {
        const key = String(char.serviceUUID || '').toLowerCase();
        if (!acc[key]) {
          acc[key] = [];
        }
        acc[key].push(char);
        return acc;
      }, {});

      const candidateServiceUuids = Object.keys(groupedByService).sort((left, right) => {
        const leftScore = hasAnyShortUuid(left, ['ffe0', 'fff0']) ? 1 : 0;
        const rightScore = hasAnyShortUuid(right, ['ffe0', 'fff0']) ? 1 : 0;
        return rightScore - leftScore;
      });

      let notifyChar = null;
      let writeChar = null;

      for (const serviceUuid of candidateServiceUuids) {
        const chars = groupedByService[serviceUuid];
        const notifyCandidates = chars.filter(char => char.isNotifiable || char.isIndicatable);
        const writeCandidates = chars.filter(
          char => char.isWritableWithResponse || char.isWritableWithoutResponse,
        );

        if (!notifyCandidates.length || !writeCandidates.length) {
          continue;
        }

        const preferredNotify =
          notifyCandidates.find(char => hasAnyShortUuid(char.uuid, ['ffe1', 'fff1'])) ||
          notifyCandidates[0];
        const preferredWrite =
          writeCandidates.find(char => hasAnyShortUuid(char.uuid, ['ffe1', 'ffe2', 'fff1', 'fff2'])) ||
          writeCandidates.find(char => char.isWritableWithoutResponse) ||
          writeCandidates[0];

        notifyChar = preferredNotify;
        writeChar = preferredWrite;
        break;
      }

      if (!notifyChar) {
        notifyChar = allChars.find(char => char.isNotifiable || char.isIndicatable) || null;
      }
      if (!writeChar) {
        const sameServiceChars = notifyChar
          ? allChars.filter(char => char.serviceUUID === notifyChar.serviceUUID)
          : [];
        writeChar =
          sameServiceChars.find(char => char.isWritableWithResponse || char.isWritableWithoutResponse) ||
          allChars.find(char => char.isWritableWithResponse || char.isWritableWithoutResponse) ||
          null;
      }
      if (!notifyChar || !writeChar) {
        throw new Error('No compatible notification/write characteristic pair found.');
      }

      connectionMetaRef.current = {
        deviceId,
        notifyServiceUUID: notifyChar.serviceUUID,
        notifyCharacteristicUUID: notifyChar.uuid,
        writeServiceUUID: writeChar.serviceUUID,
        writeCharacteristicUUID: writeChar.uuid,
        writeWithResponse: Boolean(writeChar.isWritableWithResponse),
      };
      connectedProtocolRef.current = protocol;
      hasReceivedDataRef.current = false;
      dataBufferRef.current = [];

      monitorSubscriptionRef.current = manager.monitorCharacteristicForDevice(
        deviceId,
        notifyChar.serviceUUID,
        notifyChar.uuid,
        (error, characteristic) => {
          if (!isBleSessionActive(sessionToken) || error || !characteristic?.value) {
            return;
          }

          const newBytes = decodeBase64ToBytes(characteristic.value);
          dataBufferRef.current = [...dataBufferRef.current, ...newBytes];

          const tryExtractFrame = () => {
            const buffer = dataBufferRef.current;
            if (buffer.length < 7) {
              return;
            }

            let startIdx = -1;
            for (let i = 0; i < buffer.length; i++) {
              if (
                buffer[i] === 0xDD ||
                buffer[i] === 0xEA ||
                buffer[i] === 0xA5 ||
                buffer[i] === 0x7E
              ) {
                startIdx = i;
                break;
              }
            }

            if (startIdx === -1) {
              if (buffer.length > 256) {
                dataBufferRef.current = [];
              }
              return;
            }

            if (startIdx > 0) {
              dataBufferRef.current = buffer.slice(startIdx);
            }

            const current = dataBufferRef.current;
            const startByte = current[0];
            let frameLength = 0;
            let trailerByte = 0;

            if (startByte === 0xDD) {
              if (current.length < 4) {
                return;
              }
              frameLength = current[3] + 7;
              trailerByte = 0x77;
            } else if (startByte === 0xEA) {
              if (current.length < 4) {
                return;
              }
              frameLength = current[3] + 4;
              trailerByte = 0xF5;
            } else if (startByte === 0xA5) {
              frameLength = 13;
              trailerByte = null;
            } else if (startByte === 0x7E) {
              const endIdx = current.indexOf(0x0d);
              if (endIdx === -1) {
                if (current.length > 128) {
                  dataBufferRef.current = current.slice(1);
                }
                return;
              }
              frameLength = endIdx + 1;
              trailerByte = 0x0d;
            }

            if (frameLength > 0 && current.length >= frameLength) {
              const frameBytes = current.slice(0, frameLength);
              const isMatch = trailerByte === null || frameBytes[frameBytes.length - 1] === trailerByte;

              if (isMatch) {
                const frameHex = bytesToHexFrame(frameBytes);
                const parserOrder = [
                  connectedProtocolRef.current,
                  ...TELEMETRY_PROTOCOL_CANDIDATES,
                ].filter((item, index, array) => item && array.indexOf(item) === index);

                let detectedProtocol = connectedProtocolRef.current;
                let parsed = null;

                for (const parserProtocol of parserOrder) {
                  parsed = parseProtocolFrame(parserProtocol, frameHex);
                  if (parsed) {
                    detectedProtocol = parserProtocol;
                    break;
                  }
                }

                connectedProtocolRef.current = detectedProtocol;
                const patch = toTelemetryPatch(parsed);

                appendFrameLog({
                  direction: 'RX',
                  frame: frameHex,
                  protocol: detectedProtocol,
                  parsed: Boolean(patch),
                });

                if (patch) {
                  setTelemetry(prev => ({...EMPTY_TELEMETRY, ...(prev || {}), ...patch}));
                  if (!hasReceivedDataRef.current) {
                    hasReceivedDataRef.current = true;
                    setConnectionNote(`Live battery data received (${detectedProtocol}).`);
                  }
                }

                dataBufferRef.current = current.slice(frameLength);
                if (dataBufferRef.current.length >= 7) {
                  tryExtractFrame();
                }
              } else {
                dataBufferRef.current = current.slice(1);
                tryExtractFrame();
              }
            }
          };

          tryExtractFrame();
        },
      );

      const pollProtocols = [protocol, ...TELEMETRY_PROTOCOL_CANDIDATES].filter(
        (item, index, array) => item && array.indexOf(item) === index,
      );
      const pollPlan = pollProtocols.flatMap(pollProtocol => {
        const template = getProtocolCommandTemplate(pollProtocol);
        const frames = [
          template.requestRealtimeFrame,
          template.requestCellVoltagesFrame,
          template.requestSocFrame,
          template.requestTemperatureFrame,
        ].filter(isLikelyHexFrame);
        return frames.map(frame => ({protocol: pollProtocol, frame}));
      });
      const uniquePollPlan = pollPlan.filter(
        (item, index, array) => array.findIndex(other => other.frame === item.frame) === index,
      );
      if (!uniquePollPlan.length) {
        return;
      }

      let frameIndex = 0;
      try {
        const nextPoll = uniquePollPlan[frameIndex];
        await writePollFrame(nextPoll.frame, sessionToken);
      } catch (error) {
        const nextPoll = uniquePollPlan[frameIndex];
        appendFrameLog({
          direction: 'TX',
          frame: nextPoll.frame,
          protocol: nextPoll.protocol,
          parsed: null,
          error: 'write failed',
        });
      }
      frameIndex += 1;
      pollIntervalRef.current = setInterval(() => {
        if (!isBleSessionActive(sessionToken)) {
          return;
        }
        const nextPoll = uniquePollPlan[frameIndex % uniquePollPlan.length];
        writePollFrame(nextPoll.frame, sessionToken).catch(() => {
          appendFrameLog({
            direction: 'TX',
            frame: nextPoll.frame,
            protocol: nextPoll.protocol,
            parsed: null,
            error: 'write failed',
          });
          setConnectionNote('Polling failed. Check protocol or battery compatibility.');
        });
        frameIndex += 1;
      }, 1500);
    },
    [appendFrameLog, getBleManagerForSession, isBleSessionActive, writePollFrame],
  );

  const startStaticBmsDemo = useCallback(
    (device, protocol) => {
      const name = String(device?.name || 'Static BMS Device').trim();
      const initialTelemetry = {
        ...EMPTY_TELEMETRY,
        ...buildDefaultTelemetry(),
        firmwareVersion: 'demo-fw-1.0',
        hardwareVersion: 'demo-hw-1.0',
      };

      setConnectedDeviceId(device.id);
      connectedRef.current = device.id;
      connectedProtocolRef.current = protocol;
      setConnectedDeviceMeta({
        id: device.id,
        name,
        category: 'bms',
        isStatic: true,
      });
      setConnectionKind('bms');
      setStandardBattery(null);
      setTelemetry(initialTelemetry);
      hasReceivedDataRef.current = true;
      setConnectionNote(`Connected to ${name} in static demo mode.`);
      appendFrameLog({
        direction: 'RX',
        frame: 'Static BMS connected. Streaming mock telemetry.',
        protocol,
        parsed: true,
      });

      staticDemoTickRef.current = 0;
      staticDemoIntervalRef.current = setInterval(() => {
        staticDemoTickRef.current += 1;
        setTelemetry(previous => {
          const current = previous || initialTelemetry;
          const next = getNextMockTelemetry(protocol, current, staticDemoTickRef.current);
          return next || current;
        });
      }, 1800);
    },
    [appendFrameLog],
  );

  const disconnectDeviceInternal = useCallback(
    async note => {
      const sessionToken = bleSessionRef.current;
      const previousConnectionId = connectedRef.current;
      stopRealtimeUpdates();
      setConnectedDeviceId(null);
      setTelemetry(null);
      setStandardBattery(null);
      setConnectionKind(null);
      setConnectedDeviceMeta(null);
      standardBatteryDeviceRef.current = {name: ''};
      connectedRef.current = null;
      connectedProtocolRef.current = null;
      setConnectionNote(note || 'Disconnected.');
      if (previousConnectionId && isBleSessionActive(sessionToken)) {
        try {
          await getBleManagerForSession(sessionToken).cancelDeviceConnection(previousConnectionId);
        } catch (error) {
          // Ignore disconnect races.
        }
      }
    },
    [getBleManagerForSession, isBleSessionActive, stopRealtimeUpdates],
  );

  const startScanInternal = useCallback(async () => {
    const sessionToken = bleSessionRef.current;
    if (!bluetoothEnabled) {
      setConnectionNote('Turn on Bluetooth switch first.');
      return;
    }
    if (!bleReady || !isBleSessionActive(sessionToken)) {
      setConnectionNote('BLE hardware scan unavailable.');
      return;
    }

    const granted = await requestBluetoothPermissions();
    if (!granted) {
      setConnectionNote('Bluetooth permission required.');
      return;
    }

    let state;
    try {
      state = await getBleManagerForSession(sessionToken).state();
    } catch (error) {
      if (isBleDestroyedError(error) || bleDestroyedRef.current) {
        setConnectionNote('BLE session restarted. Please scan again.');
        return;
      }
      setConnectionNote('Unable to read Bluetooth state.');
      return;
    }

    const bluetoothStateErrorNote = getBluetoothStateNote(state);
    if (bluetoothStateErrorNote) {
      setConnectionNote(bluetoothStateErrorNote);
      return;
    }

    stopScan();
    setIsScanning(true);
    setAvailableDevices([STATIC_BMS_DEVICE]);
    setConnectionNote('Scanning nearby devices...');

    scanTimeoutRef.current = setTimeout(() => {
      stopScan();
      setConnectionNote('Scan complete.');
    }, 9000);

    try {
      getBleManagerForSession(sessionToken).startDeviceScan(
        null,
        {allowDuplicates: false},
        (error, device) => {
          if (!isBleSessionActive(sessionToken)) {
            return;
          }
          if (error) {
            stopScan();
            setConnectionNote('Scan failed, using latest list.');
            return;
          }
          if (!device?.id || device.isConnectable === false) {
            return;
          }
          const name = (device.name || device.localName || '').trim();
          const fallbackName = `Unknown-${String(device.id).slice(-4)}`;
          const resolvedName = name || fallbackName;
          const looksLikeBms = isLikelyBmsDevice(resolvedName);
          const category = looksLikeBms ? 'bms' : 'unknown';
          setAvailableDevices(prev => {
            const existing = prev.find(item => item.id === device.id);
            const candidate = {
              id: device.id,
              name: resolvedName,
              mac: device.id,
              distance: device.rssi ? Math.abs(device.rssi) / 25 : 0,
              rssi: device.rssi ?? null,
              category,
            };
            if (existing) {
              return prev.map(item => (item.id === device.id ? candidate : item));
            }
            return [...prev, candidate];
          });
        },
      );
    } catch (error) {
      if (isBleDestroyedError(error) || bleDestroyedRef.current) {
        setConnectionNote('BLE session restarted. Please scan again.');
      } else {
        setConnectionNote('Scan failed to start.');
      }
      stopScan();
    }
  }, [
    bluetoothEnabled,
    bleReady,
    getBleManagerForSession,
    isBleSessionActive,
    requestBluetoothPermissions,
    stopScan,
  ]);

  const handleConnectPressInternal = useCallback(
    async device => {
      const sessionToken = bleSessionRef.current;
      if (isConnecting) {
        return;
      }
      if (connectedDeviceId === device.id) {
        await disconnectDeviceInternal(`Disconnected from ${device.name}.`);
        return;
      }
      if (!bluetoothEnabled) {
        setConnectionNote('Bluetooth is disabled.');
        return;
      }
      if (!bleReady || !isBleSessionActive(sessionToken)) {
        setConnectionNote('BLE manager not ready.');
        return;
      }

      const granted = await requestBluetoothPermissions();
      if (!granted) {
        setConnectionNote('Bluetooth permission required.');
        return;
      }

      setIsConnecting(true);
      stopScan();
      setConnectionNote(`Connecting to ${device.name}...`);
      setTelemetry(null);
      setStandardBattery(null);
      setConnectionKind(null);
      setConnectedDeviceMeta(null);
      setFrameLogs([]);
      stopRealtimeUpdates();

      try {
        if (device?.isStatic) {
          startStaticBmsDemo(device, selectedProtocol);
          return;
        }
        const manager = getBleManagerForSession(sessionToken);
        const connectOptions = {
          timeout: 15000,
          ...(Platform.OS === 'android' ? {autoConnect: false} : {}),
        };
        let connected;
        try {
          connected = await manager.connectToDevice(device.id, connectOptions);
        } catch (firstError) {
          connected = await manager.connectToDevice(device.id, connectOptions);
        }
        if (!isBleSessionActive(sessionToken)) {
          return;
        }
        await connected.discoverAllServicesAndCharacteristics();
        setConnectedDeviceId(device.id);
        connectedRef.current = connected.id;
        const normalizedName = String(device.name || '').trim();
        const deviceNameForUi = normalizedName || `Unknown-${String(device.id).slice(-4)}`;
        const looksLikeBms = isLikelyBmsDevice(deviceNameForUi);
        const discoveredCategory = looksLikeBms ? 'bms' : 'unknown';
        setConnectedDeviceMeta({
          id: device.id,
          name: deviceNameForUi,
          category: discoveredCategory,
          isStatic: Boolean(device?.isStatic),
        });
        try {
          setConnectionKind('bms');
          setConnectionNote(`Connected to ${deviceNameForUi}. Waiting for BMS data...`);
          await startTelemetryStream(connected.id, selectedProtocol, sessionToken);
          // Wait briefly for data before finalizing note
          setTimeout(() => {
            if (isBleSessionActive(sessionToken) && !hasReceivedDataRef.current) {
              setConnectionNote(
                `Connected to ${deviceNameForUi}. Stream active, waiting for valid frame...`,
              );
            }
          }, 3000);
        } catch (telemetryError) {
          const hasStandardBattery = await startStandardBatteryTracking(
            connected.id,
            deviceNameForUi,
            sessionToken,
          );
          if (hasStandardBattery) {
            setConnectionKind('standard');
            setConnectionNote(
              `Connected to ${deviceNameForUi}. BMS stream unavailable; showing standard battery service.`,
            );
          } else {
            throw telemetryError;
          }
          appendFrameLog({
            direction: 'RX',
            frame: 'BMS stream unavailable. Falling back to standard battery service (0x2A19).',
            protocol: 'Standard Battery',
            parsed: false,
          });
        }
      } catch (error) {
        stopRealtimeUpdates();
        setConnectedDeviceId(null);
        connectedRef.current = null;
        setConnectionKind(null);
        setConnectedDeviceMeta(null);
        if (isBleDestroyedError(error)) {
          setConnectionNote('BLE session restarted. Please scan again.');
        } else {
          const reason = error?.message ? ` (${error.message})` : '';
          setConnectionNote(`Failed to connect ${device.name}.${reason}`);
        }
      } finally {
        setIsConnecting(false);
      }
    },
    [
      appendFrameLog,
      bleReady,
      bluetoothEnabled,
      connectedDeviceId,
      disconnectDeviceInternal,
      getBleManagerForSession,
      isBleSessionActive,
      isConnecting,
      requestBluetoothPermissions,
      selectedProtocol,
      startStandardBatteryTracking,
      startStaticBmsDemo,
      startTelemetryStream,
      stopRealtimeUpdates,
      stopScan,
    ],
  );

  const runSafely = useCallback((action, fallbackNote) => {
    Promise.resolve(action()).catch(error => {
      if (isBleDestroyedError(error) || bleDestroyedRef.current) {
        setConnectionNote('BLE session restarted. Please scan again.');
        return;
      }
      if (fallbackNote) {
        setConnectionNote(fallbackNote);
      }
    });
  }, []);

  const startScan = useCallback(() => {
    runSafely(startScanInternal, 'Scan failed to start.');
  }, [runSafely, startScanInternal]);

  const disconnectDevice = useCallback(
    (note = 'Disconnected by user.') => {
      runSafely(() => disconnectDeviceInternal(note), 'Unable to disconnect right now.');
    },
    [disconnectDeviceInternal, runSafely],
  );

  const onConnectPress = useCallback(
    device => {
      runSafely(() => handleConnectPressInternal(device), `Failed to connect ${device?.name || 'device'}.`);
    },
    [handleConnectPressInternal, runSafely],
  );

  return {
    bleReady,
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
  };
};

export default useBluetoothManager;
