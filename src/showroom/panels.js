import * as THREE from 'three';

function panel(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d');
  paint(c);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.01 });
}

function gradient(c, stops, height) {
  const grad = c.createLinearGradient(0, 0, 0, height);
  stops.forEach((color, i) => grad.addColorStop(i / (stops.length - 1), color));
  return grad;
}

function arch(c, w, h) {
  c.beginPath();
  c.moveTo(0, h);
  c.lineTo(0, w * 0.48);
  c.bezierCurveTo(0, w * 0.23, w * 0.12, w * 0.23, w * 0.13, w * 0.23);
  c.quadraticCurveTo(w * 0.15, w * 0.115, w * 0.28, w * 0.123);
  c.bezierCurveTo(w * 0.33, w * 0.04, w * 0.43, w * 0.065, w * 0.5, 0);
  c.bezierCurveTo(w * 0.57, w * 0.065, w * 0.67, w * 0.04, w * 0.72, w * 0.123);
  c.quadraticCurveTo(w * 0.85, w * 0.115, w * 0.87, w * 0.23);
  c.bezierCurveTo(w * 0.88, w * 0.23, w, w * 0.23, w, w * 0.48);
  c.lineTo(w, h);
}

export function createPanels(monogram) {
  const gold = ['#895321', '#ffdf9f', '#a36c35', '#fff0bd', '#ba824c', '#f6ce85'];
  const jali = panel(384, 1536, (c) => {
    c.fillStyle = gradient(c, ['#824219', '#ffbd67', '#ffebb6', '#ffd987', '#975724'], 1536);
    c.fillRect(0, 0, 384, 1536);
    c.lineWidth = 6;
    c.strokeStyle = '#603817';
    c.shadowColor = '#643409';
    c.shadowBlur = 8;
    for (let i = 0; i <= 4; i++) {
      for (let j = 0; j <= 16; j++) {
        c.save();
        c.translate(i * 96, j * 96);
        c.beginPath();
        for (let k = 0; k < 8; k++) {
          c.moveTo(0, -48);
          c.lineTo(20, -48);
          c.lineTo(20, -20);
          c.lineTo(0, -12);
          c.rotate(Math.PI / 4);
        }
        c.stroke();
        c.restore();
      }
    }
    const shade = c.createLinearGradient(0, 0, 384, 0);
    ['#220f06bb', '#40190000', '#40190000', '#220f06bb'].forEach((v, i) =>
      shade.addColorStop(i / 3, v),
    );
    c.fillStyle = shade;
    c.fillRect(0, 0, 384, 1536);
  });
  const alcove = panel(768, 1024, (c) => {
    c.translate(45, 45);
    arch(c, 678, 980);
    for (const [width, color] of [
      [90, '#44220f'],
      [72, gradient(c, gold, 1000)],
      [44, '#462208'],
      [34, '#ffdda5'],
      [24, '#83502a'],
    ]) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    c.clip();
    const glow = c.createRadialGradient(339, 270, 10, 339, 400, 680);
    ['#fffade', '#ffe0aa', '#c39163', '#452011'].forEach((v, i) => glow.addColorStop(i / 3, v));
    c.fillStyle = glow;
    c.fillRect(0, 0, 678, 980);
    c.shadowColor = '#361801';
    c.shadowBlur = 65;
    c.strokeStyle = '#6a3c22';
    c.lineWidth = 17;
    c.stroke();
    for (const y of [583, 805]) {
      c.fillStyle = gradient(c, ['#4c210697', '#ffffee00'], 100);
      c.save();
      c.translate(0, y);
      c.fillRect(0, 0, 678, 100);
      c.restore();
    }
  });
  const sign = panel(2048, 1536, (c) => {
    c.translate(72, 64);
    arch(c, 1904, 1472);
    for (const [width, color] of [
      [125, '#281607'],
      [110, gradient(c, gold, 1450)],
      [77, '#54361f'],
      [64, '#ffd582'],
      [41, '#532d0d'],
      [27, '#fff1bd'],
    ]) {
      c.shadowColor = '#ffb44f';
      c.shadowBlur = 26;
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    c.clip();
    c.shadowBlur = 0;
    const glow = c.createRadialGradient(952, 870, 35, 952, 870, 1040);
    ['#174a3c', '#103d32', '#05221e', '#061612'].forEach((v, i) => glow.addColorStop(i / 3, v));
    c.fillStyle = glow;
    c.fillRect(0, 0, 1904, 1472);
    c.strokeStyle = '#f2cc84';
    c.lineWidth = 7;
    c.stroke();
    c.save();
    c.translate(769, 232);
    c.scale(1.43, 1.43);
    c.fillStyle = '#ffdda0';
    c.shadowBlur = 24;
    c.shadowColor = '#f8ab45';
    c.fill(new Path2D(monogram), 'evenodd');
    c.restore();
    c.textAlign = 'center';
    c.shadowColor = '#020806';
    c.shadowOffsetY = 14;
    c.shadowBlur = 13;
    c.font = '600 300px "Cormorant Garamond",serif';
    c.letterSpacing = '13px';
    c.fillStyle = gradient(c, ['#ffd78a', '#fff5ce', '#d5a053'], 272);
    c.translate(952, 631);
    c.fillText('RANASARIA', 0, 208, 1640);
    c.font = '500 80px "DM Sans",sans-serif';
    c.letterSpacing = '32px';
    c.fillStyle = '#ffe3ac';
    c.fillText('JEWELLERS', 12, 350);
  });
  const halo = panel(128, 128, (c) => {
    const glow = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    ['#fff7dc', '#ffc27477', '#ff9b3822', '#fa822606', '#ff882200'].forEach((v, i) =>
      glow.addColorStop([0, 0.1, 0.28, 0.58, 1][i], v),
    );
    c.fillStyle = glow;
    c.fillRect(0, 0, 128, 128);
  });
  halo.blending = THREE.AdditiveBlending;
  halo.depthWrite = false;
  return { jali, alcove, sign, halo };
}
