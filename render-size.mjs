export function getRenderSize(width, height, devicePixelRatio = 1, quality = '1080p') {
  width = Math.max(1, width);
  height = Math.max(1, height);
  const pixels = quality === '720p' ? 1280 * 720 : 1920 * 1080;
  // Bound total GPU work on Retina/4K displays while keeping the canvas aspect.
  const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(pixels / (width * height)));
  return { width: Math.max(1, Math.floor(width * ratio)), height: Math.max(1, Math.floor(height * ratio)) };
}
