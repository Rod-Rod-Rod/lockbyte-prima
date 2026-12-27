// Dibuja las cuatro cámaras simuladas en un lienzo de 640 x 360.
const ANCHO = 640, ALTO = 360;

function rect(c, color, x, y, w, h) { c.fillStyle = color; c.fillRect(x, y, w, h); }

function luz(c, x, y, radio, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, radio);
  g.addColorStop(0, color);
  g.addColorStop(1, 'transparent');
  c.fillStyle = g;
  c.fillRect(x - radio, y - radio, radio * 2, radio * 2);
}

function persona(c, x, y, t, k = 1) {
  c.save(); c.translate(x, y); c.scale(k, k);
  const paso = Math.sin(t * 7) * 9;
  c.strokeStyle = '#0b1220'; c.lineWidth = 8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, -36); c.lineTo(-paso, 0); c.moveTo(0, -36); c.lineTo(paso, 0); c.stroke();
  rect(c, '#94a3b8', -10, -74, 20, 42);
  c.strokeStyle = '#94a3b8'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(-7, -68); c.lineTo(-7 + paso, -42); c.moveTo(7, -68); c.lineTo(7 - paso, -42); c.stroke();
  c.fillStyle = '#cbd5e1'; c.beginPath(); c.arc(0, -84, 9, 0, 7); c.fill();
  c.restore();
}

function carro(c, x, y, color, k = 1, dir = 1) {
  c.save(); c.translate(x, y); c.scale(k * dir, k);
  c.fillStyle = color;
  c.beginPath(); c.moveTo(-60, 0); c.lineTo(-60, -22); c.lineTo(-38, -26); c.lineTo(-22, -46); c.lineTo(20, -46); c.lineTo(38, -26); c.lineTo(60, -20); c.lineTo(60, 0); c.fill();
  c.fillStyle = '#0f172a';
  c.beginPath(); c.moveTo(-30, -27); c.lineTo(-18, -41); c.lineTo(-2, -41); c.lineTo(-2, -27); c.moveTo(3, -27); c.lineTo(3, -41); c.lineTo(17, -41); c.lineTo(30, -27); c.fill();
  c.fillStyle = '#020617';
  for (const r of [-36, 36]) { c.beginPath(); c.arc(r, 0, 12, 0, 7); c.fill(); }
  rect(c, '#fef3c7', 54, -18, 6, 7);
  c.restore();
}

function cielo(c, hasta) {
  const g = c.createLinearGradient(0, 0, 0, hasta);
  g.addColorStop(0, '#0b1326'); g.addColorStop(1, '#2b3d5c');
  c.fillStyle = g; c.fillRect(0, 0, ANCHO, hasta);
}

// Cada escena devuelve true mientras hay algo moviéndose en cuadro.
const ESCENAS = [
  function entrada(c, t) {
    rect(c, '#334155', 0, 0, ANCHO, 230);
    for (let y = 0; y < 230; y += 23) rect(c, '#2b394d', 0, y, ANCHO, 2);
    rect(c, '#475569', 0, 230, ANCHO, 130);
    c.fillStyle = '#64748b'; c.beginPath(); c.moveTo(262, 230); c.lineTo(378, 230); c.lineTo(470, 360); c.lineTo(170, 360); c.fill();
    rect(c, '#1e293b', 262, 66, 116, 164); rect(c, '#7c4a2d', 270, 74, 100, 156);
    rect(c, '#5f3821', 282, 88, 76, 54); rect(c, '#5f3821', 282, 156, 76, 60);
    c.fillStyle = '#fbbf24'; c.beginPath(); c.arc(360, 152, 4, 0, 7); c.fill();
    for (const x of [70, 460]) { rect(c, '#1e293b', x, 84, 110, 80); rect(c, '#fcd34d', x + 6, 90, 46, 68); rect(c, '#fcd34d', x + 58, 90, 46, 68); }
    luz(c, 320, 56, 190, 'rgba(253,230,138,.38)');
    const x = (t * 62) % 1500 - 60;
    if (x < ANCHO + 40) { persona(c, x, 312, t, 1.35); return x > 0; }
    return false;
  },
  function estacionamiento(c, t) {
    cielo(c, 120); rect(c, '#1e293b', 0, 84, ANCHO, 60); rect(c, '#3b4658', 0, 144, ANCHO, 216);
    c.strokeStyle = '#cbd5e1'; c.lineWidth = 3;
    for (let i = 0; i <= 5; i++) { c.beginPath(); c.moveTo(70 + i * 100, 156); c.lineTo(30 + i * 116, 240); c.stroke(); }
    carro(c, 110, 214, '#b91c1c', .72); carro(c, 330, 214, '#64748b', .72); carro(c, 545, 214, '#0e7490', .72);
    for (const x of [160, 480]) { rect(c, '#0f172a', x, 30, 5, 120); luz(c, x + 2, 34, 130, 'rgba(226,232,240,.42)'); }
    const x = ANCHO + 100 - (t * 95) % 1900;
    if (x > -100) { carro(c, x, 326, '#e2e8f0', 1.15, -1); return x < ANCHO; }
    return false;
  },
  function techo(c, t) {
    cielo(c, 250);
    c.fillStyle = '#e2e8f0'; c.beginPath(); c.arc(540, 58, 20, 0, 7); c.fill();
    [90, 140, 70, 118, 160, 82, 130, 100].forEach((h, i) => {
      rect(c, '#111c31', i * 82, 250 - h, 74, h);
      for (let k = 0; k < Math.floor(h / 26); k++) for (let j = 0; j < 3; j++) if ((i * 7 + k * 5 + j * 3) % 4) rect(c, '#a98b45', i * 82 + 12 + j * 20, 260 - h + k * 24, 9, 11);
    });
    rect(c, '#475569', 0, 236, ANCHO, 16); rect(c, '#374151', 0, 252, ANCHO, 108);
    c.fillStyle = '#64748b'; c.fillRect(420, 190, 120, 90); rect(c, '#334155', 432, 204, 96, 60);
    c.save(); c.translate(480, 234); c.rotate(t * 4); c.fillStyle = '#94a3b8';
    for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.fillRect(0, -5, 25, 10); }
    c.restore();
    const x = (t * 48 + 200) % 1700 - 60;
    if (x < ANCHO + 40) {
      const y = 312, cola = Math.sin(t * 5) * 5;
      c.fillStyle = '#020617'; c.beginPath(); c.ellipse(x, y - 16, 24, 10, 0, 0, 7); c.fill();
      c.beginPath(); c.arc(x + 25, y - 26, 9, 0, 7); c.fill();
      c.beginPath(); c.moveTo(x + 18, y - 31); c.lineTo(x + 20, y - 42); c.lineTo(x + 26, y - 34); c.lineTo(x + 32, y - 42); c.lineTo(x + 33, y - 30); c.fill();
      c.strokeStyle = '#020617'; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - 22, y - 18); c.quadraticCurveTo(x - 40, y - 24, x - 38 + cola, y - 46);
      for (const [p, s] of [[-15, 1], [-9, -1], [11, 1], [17, -1]]) { c.moveTo(x + p, y - 10); c.lineTo(x + p + Math.sin(t * 9) * 5 * s, y); }
      c.stroke();
      return x > 0;
    }
    return false;
  },
  function calle(c, t) {
    cielo(c, 150);
    ['#334155', '#3f4a5c', '#2c3a50', '#46536a'].forEach((color, i) => {
      rect(c, color, i * 164, 60 + (i % 2) * 22, 156, 130);
      for (const dx of [22, 92]) rect(c, i % 2 ? '#fcd34d' : '#1e293b', i * 164 + dx, 104, 40, 34);
    });
    rect(c, '#64748b', 0, 186, ANCHO, 26); rect(c, '#2a3342', 0, 212, ANCHO, 118); rect(c, '#64748b', 0, 330, ANCHO, 30);
    for (let x = 10; x < ANCHO; x += 90) rect(c, '#eab308', x, 268, 48, 5);
    rect(c, '#0f172a', 78, 40, 6, 160); luz(c, 81, 44, 150, 'rgba(253,230,138,.4)');
    const a = (t * 130 + 420) % 1500 - 100, b = ANCHO + 100 - (t * 105 + 900) % 1750;
    if (b > -100) carro(c, b, 254, '#1d4ed8', .9, -1);
    if (a < ANCHO + 100) carro(c, a, 316, '#d97706', 1.05);
    return (a > 0 && a < ANCHO) || (b > 0 && b < ANCHO);
  },
];

function dibujarCamara(lienzo, indice, t, nombre, activa, fecha) {
  const c = lienzo.getContext('2d');
  let movimiento = false;
  c.clearRect(0, 0, ANCHO, ALTO);
  if (activa) movimiento = ESCENAS[indice](c, t);
  else rect(c, '#020617', 0, 0, ANCHO, ALTO);
  if (activa) for (let y = 0; y < ALTO; y += 4) rect(c, 'rgba(2,6,23,.1)', 0, y, ANCHO, 1);
  c.font = '600 17px Consolas, monospace';
  rect(c, 'rgba(2,6,23,.72)', 0, 0, ANCHO, 30);
  c.fillStyle = '#f8fafc'; c.textAlign = 'left'; c.fillText(nombre, 12, 21, 300);
  c.textAlign = 'right'; c.fillText(fecha.toLocaleString('es-GT', { hour12: false }), ANCHO - 12, 21);
  c.textAlign = 'center';
  if (!activa) { c.font = '600 26px Segoe UI, sans-serif'; c.fillText('Cámara en pausa', ANCHO / 2, ALTO / 2 + 8); }
  c.textAlign = 'left'; c.font = '600 14px Consolas, monospace';
  rect(c, 'rgba(2,6,23,.72)', 0, ALTO - 26, 104, 26); c.fillStyle = '#f8fafc'; c.fillText('SIMULACIÓN', 12, ALTO - 8);
  return movimiento;
}
