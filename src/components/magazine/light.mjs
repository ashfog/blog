// Orthographic table. A distant light at elevation e shifts the rim by h / tan(e).
// Angle starts at 12 o'clock and increases clockwise. The handle lies on the x,z plane.
const height = 138;
const rad = Math.PI / 180;
const round = n => +n.toFixed(3);
export function project(angle, elevation) {
  const x = Math.sin(angle * rad);
  const y = -Math.cos(angle * rad);
  const ratio = 1 / Math.tan(elevation * rad);
  const length = height * ratio;
  const lampX = round(284 * x);
  const lampY = round(166 * y);
  return {
    lampX, lampY, ratio,
    dx: -x * length, dy: -y * length,
    body: `rotate(${angle + 90}) scale(${round(length)} 1)`,
    rim: `translate(${round(-x * length)} ${round(-y * length)})`,
    handle: `matrix(1 0 ${round(-x * ratio)} ${round(-y * ratio)} 0 0)`,
    shine: round(50 + 46 * x) + "%",
    direction: Math.round(angle / 45) % 8
  };
}
export function angleFromPoint(x, y) {
  return (Math.round(Math.atan2(x / 284, -y / 166) / rad) + 360) % 360;
}
export function shadowText(model, zh) {
  const dirs = zh ? ["上", "右上", "右", "右下", "下", "左下", "左", "左上"] :
    ["up", "up right", "right", "down right", "down", "down left", "left", "up left"];
  const direction = dirs[(model.direction + 4) % 8];
  const ratio = model.ratio.toFixed(2);
  return zh ? `影子朝${direction} · 影长 ≈ 杯高 × ${ratio}` : `Shadow ${direction} · ${ratio} × mug height`;
}
