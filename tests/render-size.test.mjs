import test from 'node:test';
import assert from 'node:assert/strict';
import { getRenderSize } from '../render-size.mjs';

test('fullscreen stays within Full HD even on Retina and 4K displays', () => {
  for (const [width, height, dpr] of [[1920, 1080, 2], [3840, 2160, 1], [2560, 1440, 2]]) {
    assert.deepEqual(getRenderSize(width, height, dpr), { width: 1920, height: 1080 });
  }
});

test('720p reduces the actual buffer independently of display density', () => {
  for (const dpr of [1, 2, 3]) {
    assert.deepEqual(getRenderSize(1920, 1080, dpr, '720p'), { width: 1280, height: 720 });
  }
});

test('small views retain native sharpness without unnecessary supersampling', () => {
  assert.deepEqual(getRenderSize(640, 360, 1), { width: 640, height: 360 });
  assert.deepEqual(getRenderSize(640, 360, 2), { width: 1280, height: 720 });
  assert.deepEqual(getRenderSize(320, 160, 3), { width: 640, height: 320 });
  assert.deepEqual(getRenderSize(1920, 1080, 1), { width: 1920, height: 1080 });
});

test('portrait and ultrawide views preserve their shape within the pixel budget', () => {
  for (const [width, height] of [[390, 844], [3440, 1440], [1440, 3440]]) {
    for (const [quality, budget] of [['1080p', 2073600], ['720p', 921600]]) {
      const result = getRenderSize(width, height, 2, quality);
      assert.ok(result.width * result.height <= budget);
      assert.ok(Math.abs(result.width - result.height * width / height) < 3);
    }
  }
});

test('collapsed views still have valid buffer dimensions', () => {
  const size = getRenderSize(0, 0, 2);
  assert.ok(Number.isInteger(size.width) && size.width > 0);
  assert.ok(Number.isInteger(size.height) && size.height > 0);
});
