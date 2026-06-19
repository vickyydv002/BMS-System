export const TABS = ['Bluetooth', 'Data', 'Voltage', 'About'];
export const PROTOCOLS = ['Generic BLE', 'JK BMS', 'Daly', 'JBD/LLT', 'Seplos', 'Pace', 'Smart BMS'];

export const buildDefaultTelemetry = () => ({
  capacityAh: 4.0,
  usedAh: 2.0,
  soc: 99,
  currentA: 0.0,
  totalVoltage: 453.9,
  cycles: 1,
  avgTempC: 20.0,
  minTempC: 19.0,
  mosTempC: -28.0,
  chargeIntervalH: 1,
  maxChargeIntervalH: 5,
  remainingChargeMin: 7,
  firmwareVersion: '0.0',
  hardwareVersion: '0.5',
  cells: [3.311, 3.311, 3.311, 3.31, 3.31, 3.309, 3.315, 1.269, 60.113, 0.283, 65.283, 12.288],
  chargeSwitchOn: false,
  dischargeSwitchOn: false,
});

export const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

const normalizeHex = frame => frame.replace(/[^a-fA-F0-9]/g, '').toUpperCase();

const hexToBytes = frame => {
  const normalized = normalizeHex(frame);
  const bytes = [];
  for (let i = 0; i < normalized.length; i += 2) {
    bytes.push(Number.parseInt(normalized.slice(i, i + 2), 16));
  }
  return bytes;
};

const bytesToHex = bytes =>
  bytes.map(item => item.toString(16).toUpperCase().padStart(2, '0')).join(' ');

const readUInt16BE = (bytes, index) => (bytes[index] << 8) | bytes[index + 1];

const readInt16BE = (bytes, index) => {
  const value = readUInt16BE(bytes, index);
  return value > 0x7fff ? value - 0x10000 : value;
};

const calcXor = bytes => bytes.reduce((acc, item) => acc ^ item, 0x00);

const calcJbdChecksum = (command, payload = []) => {
  const sum = [command, payload.length, ...payload].reduce((acc, item) => acc + item, 0);
  const checksum = (0x10000 - sum) & 0xffff;
  return [(checksum >> 8) & 0xff, checksum & 0xff];
};

const buildGenericReadFrame = commandLow => {
  const addr = 0x01;
  const len = 0x04;
  const commandHigh = 0xff;
  const xor = calcXor([len, commandHigh, commandLow]);
  return bytesToHex([0xea, 0xd1, addr, len, commandHigh, commandLow, xor, 0xf5]);
};

const buildJbdReadFrame = command => {
  const [checksumHigh, checksumLow] = calcJbdChecksum(command);
  return bytesToHex([0xdd, 0xa5, command, 0x00, checksumHigh, checksumLow, 0x77]);
};

export const toTelemetryPatch = parsed => {
  if (!parsed) {
    return null;
  }

  const patch = {};

  if (Array.isArray(parsed.cells) && parsed.cells.length) {
    patch.cells = parsed.cells;
  }
  if (typeof parsed.totalVoltage === 'number') {
    patch.totalVoltage = parsed.totalVoltage;
  }
  if (typeof parsed.currentA === 'number') {
    patch.currentA = parsed.currentA;
  }
  if (typeof parsed.soc === 'number') {
    patch.soc = parsed.soc;
  }
  if (typeof parsed.cycles === 'number') {
    patch.cycles = parsed.cycles;
  }
  if (typeof parsed.usedAh === 'number') {
    patch.usedAh = parsed.usedAh;
  }
  if (typeof parsed.capacityAh === 'number') {
    patch.capacityAh = parsed.capacityAh;
  }
  if (typeof parsed.avgTempC === 'number') {
    patch.avgTempC = parsed.avgTempC;
  }
  if (typeof parsed.minTempC === 'number') {
    patch.minTempC = parsed.minTempC;
  }
  if (typeof parsed.mosTempC === 'number') {
    patch.mosTempC = parsed.mosTempC;
  }
  if (typeof parsed.t1TempC === 'number') {
    patch.t1TempC = parsed.t1TempC;
  }
  if (typeof parsed.t2TempC === 'number') {
    patch.t2TempC = parsed.t2TempC;
  }
  if (typeof parsed.t3TempC === 'number') {
    patch.t3TempC = parsed.t3TempC;
  }
  if (typeof parsed.chargeSwitchOn === 'boolean') {
    patch.chargeSwitchOn = parsed.chargeSwitchOn;
  }
  if (typeof parsed.dischargeSwitchOn === 'boolean') {
    patch.dischargeSwitchOn = parsed.dischargeSwitchOn;
  }

  return Object.keys(patch).length ? patch : null;
};

const parseGenericBleFrame = frame => {
  const bytes = hexToBytes(frame);
  if (bytes.length < 8 || bytes[0] !== 0xea || bytes[1] !== 0xd1 || bytes[bytes.length - 1] !== 0xf5) {
    return null;
  }

  const commandLow = bytes[5];
  const payloadEnd = bytes.length - 2;

  if (commandLow === 0x02) {
    const cellCount = bytes[6] || 0;
    const start = 9;
    const cells = [];

    for (let i = 0; i < cellCount; i += 1) {
      const offset = start + i * 2;
      if (offset + 1 >= payloadEnd) {
        break;
      }
      cells.push(readUInt16BE(bytes, offset) / 1000);
    }

    const totalVoltage =
      cells.length > 0 ? Number(cells.reduce((sum, item) => sum + item, 0).toFixed(1)) : undefined;

    return {cells, totalVoltage};
  }

  if (commandLow === 0x03) {
    const status = bytes[6] ?? 0;
    const currentRaw = bytes.length >= 9 ? readUInt16BE(bytes, 7) : 0;
    const currentA = Number((currentRaw / 100).toFixed(1));
    const chargeSwitchOn = (status & 0x02) === 0x02;
    const dischargeSwitchOn = (status & 0x01) === 0x01;

    return {currentA, chargeSwitchOn, dischargeSwitchOn};
  }

  if (commandLow === 0x04) {
    let index = 6;
    let soc;
    let cycles;
    let totalVoltage;
    let avgTempC;
    let minTempC;
    let usedAh;
    let capacityAh;

    while (index < payloadEnd) {
      const flag = bytes[index];
      index += 1;

      if (flag === 0x01 && index < payloadEnd) {
        soc = bytes[index];
        index += 1;
        continue;
      }

      if (flag === 0x02 && index + 1 < payloadEnd) {
        cycles = readUInt16BE(bytes, index);
        index += 2;
        continue;
      }

      if (flag === 0x03 && index + 1 < payloadEnd) {
        usedAh = readUInt16BE(bytes, index) / 10;
        index += 2;
        continue;
      }

      if (flag === 0x04 && index + 1 < payloadEnd) {
        capacityAh = readUInt16BE(bytes, index) / 10;
        index += 2;
        continue;
      }

      if (flag === 0x48 && index + 1 < payloadEnd) {
        totalVoltage = Number((readUInt16BE(bytes, index) / 1000).toFixed(1));
        index += 2;
        continue;
      }

      if (flag === 0x61 && index < payloadEnd) {
        const temp = bytes[index] - 40;
        avgTempC = temp;
        minTempC = temp;
        index += 1;
        continue;
      }

      // Unknown TLV key, skip one byte as fallback.
      index += 1;
    }

    return {soc, cycles, totalVoltage, avgTempC, minTempC, usedAh, capacityAh};
  }

  return null;
};

const parseJbdBasicFrame = bytes => {
  const status = bytes[2];
  const length = bytes[3];
  if (status !== 0x00 || length < 23) {
    return null;
  }

  const data = bytes.slice(4, 4 + length);
  const totalVoltage = Number(((readUInt16BE(data, 0) * 10) / 1000).toFixed(1));
  const currentA = Number((readInt16BE(data, 2) / 100).toFixed(1));
  const usedAh = Number((readUInt16BE(data, 4) / 100).toFixed(1));
  const capacityAh = Number((readUInt16BE(data, 6) / 100).toFixed(1));
  const cycles = readUInt16BE(data, 8);
  const soc = data[19] ?? undefined;
  const fet = data[20] ?? 0;
  const ntcCount = data[22] ?? 0;

  const temperatures = [];
  for (let i = 0; i < ntcCount; i += 1) {
    const offset = 23 + i * 2;
    if (offset + 1 >= data.length) {
      break;
    }
    const kelvinX10 = readUInt16BE(data, offset);
    temperatures.push((kelvinX10 - 2731) / 10);
  }

  const avgTempC = temperatures.length
    ? Number((temperatures.reduce((sum, item) => sum + item, 0) / temperatures.length).toFixed(1))
    : undefined;
  const minTempC = temperatures.length ? Number(Math.min(...temperatures).toFixed(1)) : undefined;
  const mosTempC = temperatures.length ? Number(temperatures[0].toFixed(1)) : undefined;
  const t1TempC = temperatures.length > 0 ? Number(temperatures[0].toFixed(1)) : undefined;
  const t2TempC = temperatures.length > 1 ? Number(temperatures[1].toFixed(1)) : undefined;
  const t3TempC = temperatures.length > 2 ? Number(temperatures[2].toFixed(1)) : undefined;

  return {
    totalVoltage,
    currentA,
    usedAh,
    capacityAh,
    cycles,
    soc,
    avgTempC,
    minTempC,
    mosTempC,
    t1TempC,
    t2TempC,
    t3TempC,
    chargeSwitchOn: (fet & 0x01) === 0x01,
    dischargeSwitchOn: (fet & 0x02) === 0x02,
  };
};

const parseJbdCellFrame = bytes => {
  const status = bytes[2];
  const length = bytes[3];
  if (status !== 0x00 || length < 2) {
    return null;
  }

  const data = bytes.slice(4, 4 + length);
  const cells = [];
  for (let index = 0; index + 1 < data.length; index += 2) {
    cells.push(readUInt16BE(data, index) / 1000);
  }

  const totalVoltage =
    cells.length > 0 ? Number(cells.reduce((sum, item) => sum + item, 0).toFixed(1)) : undefined;

  return {cells, totalVoltage};
};

const parseJbdFrame = frame => {
  const bytes = hexToBytes(frame);
  if (bytes.length < 7 || bytes[0] !== 0xdd || bytes[bytes.length - 1] !== 0x77) {
    return null;
  }

  const command = bytes[1];
  if (command === 0x03) {
    return parseJbdBasicFrame(bytes);
  }
  if (command === 0x04) {
    return parseJbdCellFrame(bytes);
  }
  return null;
};

const MOCK_RESPONSE_FRAMES = {
  'Generic BLE': [
    'EA D1 01 14 FF 02 04 02 04 0D 2E 0D 31 0D 2F 0D 30 55 F5',
    'EA D1 01 0A FF 03 03 01 F4 00 00 04 F5',
    'EA D1 01 10 FF 04 01 63 02 00 64 48 10 E5 9A F5',
  ],
  'JBD/LLT': [
    'DD 03 00 1B 17 00 FF 9C 02 D0 03 E8 00 02 24 91 00 00 00 00 00 00 12 57 03 0F 02 0B 76 0B 82 F8 9A 77',
    'DD 04 00 18 0D 2E 0D 30 0D 2F 0D 2E 0D 2D 0D 2F 0D 30 0D 2E 0D 2C 0D 2B 0D 2A 0D 29 F9 F9 77',
  ],
};

MOCK_RESPONSE_FRAMES['JK BMS'] = MOCK_RESPONSE_FRAMES['JBD/LLT'];

const parseDalyFrame = frame => {
  const bytes = hexToBytes(frame);
  if (bytes.length < 13 || bytes[0] !== 0xa5) {
    return null;
  }
  const cmd = bytes[2];
  const data = bytes.slice(4, 12);

  if (cmd === 0x90) {
    const totalVoltage = readUInt16BE(data, 0) / 10;
    const currentA = (readUInt16BE(data, 4) - 30000) / 10;
    const soc = readUInt16BE(data, 6) / 10;
    return {totalVoltage, currentA, soc};
  }
  if (cmd === 0x92) {
    const avgTempC = data[0] - 40;
    const minTempC = data[2] - 40;
    return {avgTempC, minTempC, mosTempC: avgTempC};
  }
  return null;
};

const parseSeplosFrame = frame => {
  if (frame.length < 20 || !frame.startsWith('~') || !frame.endsWith('\r')) {
    return null;
  }
  const info = frame.slice(13, -5);

  if (info.length < 16) {
    return null;
  }

  try {
    const readHex16 = (str, offset) => Number.parseInt(str.slice(offset, offset + 4), 16);

    const cellCount = Number.parseInt(info.slice(0, 2), 16);
    const cells = [];
    for (let i = 0; i < cellCount; i++) {
      cells.push(readHex16(info, 2 + i * 4) / 1000);
    }

    let offset = 2 + cellCount * 4;
    const tempCount = Number.parseInt(info.slice(offset, offset + 2), 16);
    offset += 2;

    const temperatures = [];
    for (let i = 0; i < tempCount; i++) {
      const kelvinX10 = readHex16(info, offset + i * 4);
      temperatures.push((kelvinX10 - 2731) / 10);
    }
    offset += tempCount * 4;

    const currentRaw = readHex16(info, offset);
    const currentA = (currentRaw > 0x7fff ? currentRaw - 0x10000 : currentRaw) / 100;
    offset += 4;

    const totalVoltage = readHex16(info, offset) / 100;
    offset += 4;

    const remainingAh = readHex16(info, offset) / 100;
    offset += 4;

    offset += 2; // skip user-defined
    const totalCapacityAh = readHex16(info, offset) / 100;
    offset += 4;

    const soc = (remainingAh / (totalCapacityAh || 1)) * 100;

    const avgTempC = temperatures.length
      ? temperatures.reduce((a, b) => a + b, 0) / temperatures.length
      : undefined;

    return {
      cells,
      totalVoltage,
      currentA,
      soc,
      avgTempC,
      minTempC: temperatures.length ? Math.min(...temperatures) : undefined,
      usedAh: totalCapacityAh - remainingAh,
      capacityAh: totalCapacityAh,
    };
  } catch (e) {
    return null;
  }
};

const parseJkBmsFrame = frame => {
  const bytes = hexToBytes(frame);
  if (bytes.length < 11 || bytes[0] !== 0x4e || bytes[1] !== 0x57) {
    return null;
  }

  const payload = bytes.slice(11, -4);
  let offset = 0;
  const patch = {};

  while (offset < payload.length) {
    const type = payload[offset];
    offset += 1;

    if (type === 0x79) { // Cell voltages
      const count = payload[offset] / 3;
      offset += 1;
      const cells = [];
      for (let i = 0; i < count; i++) {
        cells.push(readUInt16BE(payload, offset + 1) / 1000);
        offset += 3;
      }
      patch.cells = cells;
    } else if (type === 0x80) { // Temp 1
      patch.avgTempC = readInt16BE(payload, offset);
      offset += 2;
    } else if (type === 0x81) { // Temp 2
      patch.minTempC = readInt16BE(payload, offset);
      offset += 2;
    } else if (type === 0x82) { // MOS Temp
      patch.mosTempC = readInt16BE(payload, offset);
      offset += 2;
    } else if (type === 0x83) { // Total Voltage
      patch.totalVoltage = readUInt16BE(payload, offset) / 100;
      offset += 2;
    } else if (type === 0x84) { // Current
      patch.currentA = readInt16BE(payload, offset) / 100;
      offset += 2;
    } else if (type === 0x85) { // SOC
      patch.soc = payload[offset];
      offset += 1;
    } else {
      offset += 1; // skip unknown
    }
  }
  return Object.keys(patch).length ? patch : null;
};

export const parseProtocolFrame = (protocol, frame) => {
  if (protocol === 'Generic BLE') {
    return parseGenericBleFrame(frame);
  }
  if (protocol === 'JBD/LLT') {
    return parseJbdFrame(frame);
  }
  if (protocol === 'JK BMS') {
    const jbd = parseJbdFrame(frame);
    if (jbd) return jbd;
    return parseJkBmsFrame(frame);
  }
  if (protocol === 'Daly') {
    return parseDalyFrame(frame);
  }
  if (protocol === 'Seplos' || protocol === 'Pace') {
    return parseSeplosFrame(frame);
  }
  return null;
};

export const getNextMockTelemetry = (protocol, currentTelemetry, tick) => {
  const frames = MOCK_RESPONSE_FRAMES[protocol];
  if (!frames?.length) {
    return null;
  }

  const frame = frames[tick % frames.length];
  const parsed = parseProtocolFrame(protocol, frame);
  const patch = toTelemetryPatch(parsed);

  if (!patch) {
    return null;
  }

  return {
    ...currentTelemetry,
    ...patch,
  };
};

export const getCellStats = cells => {
  if (!cells.length) {
    return {high: 0, low: 0, diff: 0, average: 0};
  }
  const high = Math.max(...cells);
  const low = Math.min(...cells);
  const diff = high - low;
  const average = cells.reduce((sum, cell) => sum + cell, 0) / cells.length;
  return {high, low, diff, average};
};

export const getSocStatus = soc => {
  if (soc >= 80) {
    return {label: 'Normal', color: '#0B1D10', bg: '#7BFF5B'};
  }
  if (soc >= 40) {
    return {label: 'Medium', color: '#93FF73', bg: '#123021'};
  }
  return {label: 'Low', color: '#7AC497', bg: '#102118'};
};

export const getProtocolCommandTemplate = protocol => {
  if (protocol === 'Pace') {
    return {
      protocol,
      transport: 'UART-over-BLE',
      requestRealtimeFrame: '~20004642E00200FD37\r',
      requestCellVoltagesFrame: '~20004642E00200FD37\r',
      requestSocFrame: '~20004642E00200FD37\r',
      requestTemperatureFrame: '~20004642E00200FD37\r',
      parseRealtimeResponse: 'ASCII parser: CID2 0x42',
    };
  }

  if (protocol === 'Smart BMS') {
    return {
      protocol,
      transport: 'Generic UART',
      requestRealtimeFrame: 'AA 55 01 01 00 00 01',
      requestCellVoltagesFrame: 'AA 55 01 02 00 00 02',
      requestSocFrame: 'AA 55 01 01 00 00 01',
      requestTemperatureFrame: 'AA 55 01 01 00 00 01',
      parseRealtimeResponse: 'AA 55 parser',
    };
  }

  if (protocol === 'Generic BLE') {
    return {
      protocol,
      transport: 'BLE UART (FFE0/FFE1)',
      requestRealtimeFrame: buildGenericReadFrame(0x03),
      requestCellVoltagesFrame: buildGenericReadFrame(0x02),
      requestSocFrame: buildGenericReadFrame(0x04),
      parseRealtimeResponse: 'EA-D1 parser: cmd 0x02/0x03/0x04 + XOR',
    };
  }

  if (protocol === 'JBD/LLT' || protocol === 'JK BMS') {
    return {
      protocol,
      transport: 'UART-over-BLE',
      requestRealtimeFrame: buildJbdReadFrame(0x03),
      requestCellVoltagesFrame: buildJbdReadFrame(0x04),
      requestSocFrame: buildJbdReadFrame(0x03),
      parseRealtimeResponse: 'DD parser: cmd 0x03/0x04 + SUM checksum',
    };
  }

  if (protocol === 'Daly') {
    return {
      protocol,
      transport: 'UART-over-BLE (8N1)',
      requestRealtimeFrame: 'A5 40 90 08 00 00 00 00 00 00 00 00 7D',
      requestCellVoltagesFrame: 'A5 40 91 08 00 00 00 00 00 00 00 00 7E',
      requestSocFrame: 'A5 40 90 08 00 00 00 00 00 00 00 00 7D',
      requestTemperatureFrame: 'A5 40 92 08 00 00 00 00 00 00 00 00 7F',
      parseRealtimeResponse: 'A5 parser: cmd 0x90/0x91/0x92 + SUM checksum',
    };
  }

  if (protocol === 'Seplos') {
    return {
      protocol,
      transport: 'RS485-over-BLE',
      requestRealtimeFrame: '~20004642E00200FD37\r',
      requestCellVoltagesFrame: '~20004642E00200FD37\r',
      requestSocFrame: '~20004642E00200FD37\r',
      requestTemperatureFrame: '~20004642E00200FD37\r',
      parseRealtimeResponse: 'ASCII parser: CID2 0x42 (Realtime Data)',
    };
  }

  return {
    protocol,
    transport: 'Pending',
    requestRealtimeFrame: 'TODO_FROM_PROTOCOL_PDF',
    requestCellVoltagesFrame: 'TODO_FROM_PROTOCOL_PDF',
    requestSocFrame: 'TODO_FROM_PROTOCOL_PDF',
    parseRealtimeResponse: 'TODO_FROM_PROTOCOL_PDF',
  };
};

export const formatOneDecimal = value => Number(value).toFixed(1);
export const formatThreeDecimal = value => Number(value).toFixed(3);
