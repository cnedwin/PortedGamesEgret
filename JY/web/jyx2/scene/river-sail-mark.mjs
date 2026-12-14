import { Texture3D } from '@egret/engine/world3d';

// Wing, Egret 7 micro mark. Paths and accent circles from
// public/brand/svg/egret7-favicon.svg at cc5d1a073e380d7bd5e4e28bdbf7d7f19b6b30c1.
// The original dark field is supplied by the cloth. Keep its two inks in
// a single linear coverage mask, without an image request or an SVG loader.
const bird = 'M 5.5 19.8 L 19.7 11.4 C 24.1 5.4 30.4 4.0 35.3 7.1 C 40.4 10.1 44.2 15.8 52.6 15.5 C 48.3 19.6 43.3 19.0 38.7 16.3 C 41.3 24.1 38.0 29.9 30.8 32.7 C 25.2 35.0 23.0 38.6 24.8 42.2 C 27.1 46.8 33.8 47.1 39.8 43.3 C 46.4 45.5 51.6 50.4 56.2 58.2 C 48.7 57.9 42.1 54.4 36.6 49.4 C 28.2 53.4 19.1 50.5 16.5 44.3 C 12.9 35.8 19.4 29.8 27.8 26.1 C 34.1 23.4 35.0 16.6 30.7 13.3 C 27.6 10.9 23.9 11.1 20.6 14.8 Z';
const wing = 'M 39.6 40.7 C 46 44.0 51.5 50.1 55.3 55.3';

export function createSailMark() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.scale(4,4);
  // The red channel is 1 everywhere so the shader can recover incident
  // light. White edges are neutral for all non-sail UVs on the same draw.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0,0,64,64);
  ctx.fillStyle = '#ff0000';
  ctx.fill(new Path2D(bird));
  ctx.strokeStyle = ctx.fillStyle = '#ff00ff';
  ctx.lineCap = 'round';
  ctx.lineWidth = 3.6;
  ctx.stroke(new Path2D(wing));
  ctx.beginPath();
  ctx.arc(37,39.5,3.5,0,2*Math.PI);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(55.3,55.3,2.2,0,2*Math.PI);
  ctx.fill();
  return new Texture3D(canvas,{flipY:true,wrapS:'clamp',wrapT:'clamp',mipmaps:true,anisotropy:4});
}
