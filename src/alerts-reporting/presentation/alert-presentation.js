export const isSignalAlert = type => type === 'signal' || type === 'offline';
export const alertTitleKey = type => ({temperature:'temperatureAlert',humidity:'humidityAlert',signal:'offlineAlert',offline:'offlineAlert'}[type] || 'operationalAlert');
export function alertMeasurement(alert) {
  if (isSignalAlert(alert.type) || !Number.isFinite(alert.reading)) return null;
  if (alert.type === 'temperature') return {value:alert.reading,unit:'°C'};
  if (alert.type === 'humidity') return {value:alert.reading,unit:'%'};
  return null;
}
