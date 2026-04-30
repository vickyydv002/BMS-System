const parseVoltage = value => Number.parseFloat(value);

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

export const calculateBatteryPercentage = ({voltage, minVoltage, maxVoltage}) => {
  const current = parseVoltage(voltage);
  const min = parseVoltage(minVoltage);
  const max = parseVoltage(maxVoltage);

  if ([current, min, max].some(Number.isNaN) || max <= min) {
    return null;
  }

  const ratio = ((current - min) / (max - min)) * 100;
  return Math.round(clamp(ratio, 0, 100));
};

export const getBatteryStatus = percentage => {
  if (percentage >= 80) {
    return {label: 'Excellent', color: '#44d18f'};
  }

  if (percentage >= 50) {
    return {label: 'Normal', color: '#f5c056'};
  }

  if (percentage >= 20) {
    return {label: 'Low', color: '#ff9f43'};
  }

  return {label: 'Critical', color: '#ff6b6b'};
};
