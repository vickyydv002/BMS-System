import {
  clamp,
  toTelemetryPatch,
  getCellStats,
  getSocStatus,
  getProtocolCommandTemplate,
  parseProtocolFrame,
  formatOneDecimal,
  formatThreeDecimal,
} from '../src/utils/bms';

describe('BMS Utilities', () => {
  describe('clamp', () => {
    test('should clamp values within range', () => {
      expect(clamp(5, 0, 10)).toBe(5);
      expect(clamp(-1, 0, 10)).toBe(0);
      expect(clamp(11, 0, 10)).toBe(10);
    });
  });

  describe('getCellStats', () => {
    test('should calculate correct stats for cells', () => {
      const cells = [3.31, 3.32, 3.30, 3.31];
      const stats = getCellStats(cells);
      expect(stats.high).toBe(3.32);
      expect(stats.low).toBe(3.30);
      expect(stats.diff).toBeCloseTo(0.02);
      expect(stats.average).toBeCloseTo(3.31);
    });

    test('should handle empty cells array', () => {
      const stats = getCellStats([]);
      expect(stats.high).toBe(0);
      expect(stats.low).toBe(0);
      expect(stats.diff).toBe(0);
      expect(stats.average).toBe(0);
    });
  });

  describe('getSocStatus', () => {
    test('should return correct label and color based on SOC percentage', () => {
      expect(getSocStatus(85)).toEqual({label: 'Normal', color: '#0B1D10', bg: '#7BFF5B'});
      expect(getSocStatus(50)).toEqual({label: 'Medium', color: '#93FF73', bg: '#123021'});
      expect(getSocStatus(20)).toEqual({label: 'Low', color: '#7AC497', bg: '#102118'});
    });
  });

  describe('toTelemetryPatch', () => {
    test('should extract non-empty fields to a patch object', () => {
      const parsed = {
        cells: [3.3],
        totalVoltage: 48,
        soc: 90,
      };
      const patch = toTelemetryPatch(parsed);
      expect(patch).toEqual({
        cells: [3.3],
        totalVoltage: 48,
        soc: 90,
      });
    });

    test('should return null for empty or invalid inputs', () => {
      expect(toTelemetryPatch(null)).toBeNull();
      expect(toTelemetryPatch({})).toBeNull();
    });
  });

  describe('formatDecimals', () => {
    test('should format numbers correctly', () => {
      expect(formatOneDecimal(3.3333)).toBe('3.3');
      expect(formatThreeDecimal(3.3333)).toBe('3.333');
    });
  });

  describe('parseProtocolFrame', () => {
    test('Generic BLE cell voltages frame', () => {
      const frame = 'EA D1 01 14 FF 02 04 02 04 0D 2E 0D 31 0D 2F 0D 30 55 F5';
      const parsed = parseProtocolFrame('Generic BLE', frame);
      expect(parsed).toBeDefined();
      expect(parsed.cells).toEqual([3.374, 3.377, 3.375, 3.376]);
      expect(parsed.totalVoltage).toBeCloseTo(13.5);
    });

    test('Generic BLE status frame', () => {
      const frame = 'EA D1 01 0A FF 03 03 01 F4 00 00 04 F5';
      const parsed = parseProtocolFrame('Generic BLE', frame);
      expect(parsed).toBeDefined();
      expect(parsed.currentA).toBe(5.0);
      expect(parsed.chargeSwitchOn).toBe(true);
      expect(parsed.dischargeSwitchOn).toBe(true);
    });

    test('Generic BLE telemetry frame', () => {
      const frame = 'EA D1 01 10 FF 04 01 63 02 00 64 48 10 E5 9A F5';
      const parsed = parseProtocolFrame('Generic BLE', frame);
      expect(parsed).toBeDefined();
      expect(parsed.soc).toBe(99);
      expect(parsed.cycles).toBe(100);
      expect(parsed.totalVoltage).toBeCloseTo(4.3);
    });

    test('JBD/LLT basic info frame', () => {
      const frame = 'DD 03 00 1B 17 00 FF 9C 02 D0 03 E8 00 02 24 91 00 00 00 00 00 00 12 57 03 0F 02 0B 76 0B 82 F8 9A 77';
      const parsed = parseProtocolFrame('JBD/LLT', frame);
      expect(parsed).toBeDefined();
      expect(parsed.totalVoltage).toBe(58.9); // 0x1700 * 10 / 1000 = 58.88 -> toFixed(1) -> 58.9
      expect(parsed.currentA).toBe(-1.0); // 0xFF9C = -100 / 100 = -1.0
      expect(parsed.soc).toBe(87);
      expect(parsed.cycles).toBe(2);
    });

    test('JBD/LLT cell voltages frame', () => {
      const frame = 'DD 04 00 18 0D 2E 0D 30 0D 2F 0D 2E 0D 2D 0D 2F 0D 30 0D 2E 0D 2C 0D 2B 0D 2A 0D 29 F9 F9 77';
      const parsed = parseProtocolFrame('JBD/LLT', frame);
      expect(parsed).toBeDefined();
      expect(parsed.cells).toHaveLength(12);
      expect(parsed.cells[0]).toBe(3.374); // 0x0D2E / 1000 = 3.374
      expect(parsed.cells[11]).toBe(3.369); // 0x0D29 / 1000 = 3.369
      expect(parsed.totalVoltage).toBeCloseTo(40.5);
    });
  });

  describe('getProtocolCommandTemplate', () => {
    test('should return templates for supported protocols', () => {
      const protocols = ['Generic BLE', 'JBD/LLT', 'JK BMS', 'Daly', 'Seplos', 'Pace', 'Smart BMS'];
      protocols.forEach(proto => {
        const template = getProtocolCommandTemplate(proto);
        expect(template.protocol).toBe(proto);
        expect(template.transport).toBeDefined();
        expect(template.requestRealtimeFrame).toBeDefined();
      });
    });
  });
});
