import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FPS_BADGE,
  FPS_MARGINAL_MIN,
  FPS_NOMINAL_MIN,
  ZONE_RECOIL_BASELINE,
  calcZoneDelta,
  getFpsBadge,
} from './telemetry.js';

const EPS = 1e-9;

test('ngưỡng export đúng rules 13.2', () => {
  assert.equal(FPS_NOMINAL_MIN, 59.4);
  assert.equal(FPS_MARGINAL_MIN, 55);
});

test('getFpsBadge: 3 vùng và biên', () => {
  assert.equal(getFpsBadge(60), 'NOMINAL');
  assert.equal(getFpsBadge(59.4), 'NOMINAL');
  assert.equal(getFpsBadge(59.39), 'MARGINAL');
  assert.equal(getFpsBadge(57), 'MARGINAL');
  assert.equal(getFpsBadge(55), 'MARGINAL');
  assert.equal(getFpsBadge(54.99), 'DESYNC');
  assert.equal(getFpsBadge(50), 'DESYNC');
});

test('getFpsBadge: giá trị không hữu hạn → UNKNOWN, không ép kiểu, không throw', () => {
  for (const bad of [NaN, Infinity, -Infinity, '60', null, undefined]) {
    assert.equal(getFpsBadge(bad), FPS_BADGE.UNKNOWN, `input ${String(bad)}`);
  }
});

test('calcZoneDelta: zone có trong bảng', () => {
  assert.ok(Math.abs(calcZoneDelta(0.72, 'AS') - (0.72 - 0.75)) < EPS);
  assert.ok(Math.abs(calcZoneDelta(1.08, 'KR') - 0.28) < EPS);
  assert.ok(Math.abs(calcZoneDelta(0.85, 'SEA')) < EPS);
});

test('calcZoneDelta: zone lạ → 0, kể cả tên thuộc tính kế thừa', () => {
  assert.equal(calcZoneDelta(0.9, 'EU'), 0);
  assert.equal(calcZoneDelta(0.9, undefined), 0);
  assert.equal(calcZoneDelta(0.9, 'toString'), 0);
});

test('calcZoneDelta: recoil không hữu hạn → null, ưu tiên hơn zone lạ', () => {
  assert.equal(calcZoneDelta(NaN, 'AS'), null);
  assert.equal(calcZoneDelta(Infinity, 'KR'), null);
  assert.equal(calcZoneDelta('0.7', 'AS'), null);
  assert.equal(calcZoneDelta(NaN, 'EU'), null);
});

test('bảng dùng chung không sửa được', () => {
  assert.ok(Object.isFrozen(ZONE_RECOIL_BASELINE));
  assert.ok(Object.isFrozen(FPS_BADGE));
});
