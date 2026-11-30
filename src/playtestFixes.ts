export const CAMERA_LOOK_AHEAD = 110;
export function cameraOffset(current: number, direction: number, velocity: number, delta: number) {
  const target = direction > 0 ? -CAMERA_LOOK_AHEAD : CAMERA_LOOK_AHEAD;
  const change = (target-current)*(1-Math.exp(-delta/600));
  const maxStep = Math.abs(velocity)*.40*Math.max(0,delta)/1000;
  return current+Math.max(-maxStep,Math.min(maxStep,change));
}
export function firstConnected<T extends {connected: boolean}>(pads: readonly (T|null|undefined)[]|undefined): T|undefined {
  return pads?.find((pad): pad is T => Boolean(pad?.connected));
}
export function shiftDeadline(deadline: number, pausedAt: number, resumedAt: number) {
  return deadline > pausedAt && Number.isFinite(deadline) ? deadline+Math.max(0,resumedAt-pausedAt) : deadline;
}
export function sampleProgress(count: number, goal: number) {
  return `${Math.min(count,goal)}/${goal}${count>goal?` +${count-goal}`:''}`;
}
export function movingLedgeSpeed(level: string, x: number, elapsed: number, quake: boolean) {
  return level==='PER-1' && x>4600 && x<6900 ? 70+45*(1+Math.sin(elapsed/650)) : 65+Math.floor(x/2300)*8+(quake?25:0);
}
export type Box = {left:number;right:number;top:number;bottom:number};
/** Find a clear starting body (30 x 54), above any overlapping platform. */
export function safeRespawnY(x:number, y:number, obstacles: readonly Box[]) {
  for (let i=0;i<=obstacles.length;i++) {
    const hits=obstacles.filter(b=>x+15>b.left && x-15<b.right && y+28>b.top && y-26<b.bottom);
    if (!hits.length) return y;
    y=Math.min(...hits.map(b=>b.top-30));
  }
  return y;
}
export function portraitURL(source: HTMLCanvasElement|HTMLImageElement): string {
  if (source instanceof HTMLCanvasElement) return source.toDataURL();
  const canvas=document.createElement('canvas');
  canvas.width=source.naturalWidth||source.width;canvas.height=source.naturalHeight||source.height;
  const context=canvas.getContext('2d');
  if(!context||!canvas.width||!canvas.height) return '';
  context.drawImage(source,0,0);
  return canvas.toDataURL();
}
export function isPortraitTouch() {return document.documentElement.classList.contains('touch-layout') && matchMedia('(orientation: portrait)').matches;}
