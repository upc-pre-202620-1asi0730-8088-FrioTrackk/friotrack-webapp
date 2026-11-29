export function isAnalyticsMonth(value) {
  return typeof value === 'string' && /^(?:20\d{2}|2100)-(?:0[1-9]|1[0-2])$/.test(value);
}
