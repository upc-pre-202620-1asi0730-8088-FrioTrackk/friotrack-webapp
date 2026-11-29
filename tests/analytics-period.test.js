import test from 'node:test';
import assert from 'node:assert/strict';
import { isAnalyticsMonth } from '../src/alerts-reporting/domain/analytics-period.js';

test('analytics accepts only months supported by both monthly and quarterly selectors', () => {
  for (const value of ['2000-01', '2026-12', '2100-12']) {
    assert.equal(isAnalyticsMonth(value), true);
  }
  for (const value of [null, '', '1999-12', '2101-01', '2026-00', '2026-13', '2026-1', '2026-11\n']) {
    assert.equal(isAnalyticsMonth(value), false);
  }
});
