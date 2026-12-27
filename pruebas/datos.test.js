const test = require('node:test');
const assert = require('node:assert');
const d = require('../datos.js');
const AHORA = new Date(2025, 4, 30, 12).getTime();

test('empieza con 500 eventos ordenados y sin repetir id', () => {
  const { eventos } = d.estadoInicial(AHORA);
  assert.equal(eventos.length, 500);
  assert.equal(new Set(eventos.map(e => e.id)).size, 500);
  assert.ok(eventos.every((e, i) => e.fecha < AHORA && (!i || e.fecha <= eventos[i - 1].fecha)));
});
test('abrir una puerta con el sistema armado genera alerta', () => {
  const e = d.estadoInicial(AHORA);
  d.cambiarPuerta(e, 0, false, AHORA);
  assert.equal(e.eventos[0].tipo, 'alerta'); assert.equal(e.eventos[0].id, 501); assert.equal(e.puertas[0].cerrada, false);
  d.cambiarPuerta(e, 0, false, AHORA);
  assert.equal(e.eventos.length, 501);
});
test('abrir desarmado es un acceso normal', () => {
  const e = d.estadoInicial(AHORA); e.modo = 'apagado';
  d.cambiarPuerta(e, 1, false, AHORA);
  assert.equal(e.eventos[0].tipo, 'acceso');
});
test('los eventos no crecen sin límite', () => {
  const e = d.estadoInicial(AHORA);
  for (let i = 0; i < 400; i++) d.agregarEvento(e, { tipo: 'sistema', lugar: 'Central', detalle: 'x' }, AHORA);
  assert.equal(e.eventos.length, d.MAXIMO_EVENTOS);
});
test('filtra por tipo, fecha y texto sin tildes', () => {
  const { eventos } = d.estadoInicial(AHORA);
  assert.ok(d.filtrarEventos(eventos, { tipo: 'alerta' }, AHORA).every(e => e.tipo === 'alerta'));
  assert.ok(d.filtrarEventos(eventos, { texto: 'porton' }, AHORA).length > 0);
  assert.ok(d.filtrarEventos(eventos, { dias: 1 }, AHORA).length < 500);
});
test('cuenta por día', () => {
  const dias = d.eventosPorDia([{ fecha: AHORA }, { fecha: AHORA - 86400000 }], AHORA);
  assert.deepEqual(dias.map(x => x.total), [0, 0, 0, 0, 0, 1, 1]);
});
test('CSV escapa comillas y fórmulas', () => {
  const csv = d.eventosACSV([{ id: 1, fecha: AHORA, tipo: 'sistema', lugar: '=A1', detalle: 'di "hola"' }]);
  assert.match(csv, /"'=A1","di ""hola"""/);
});
test('al volver después de días llena el hueco sin repetir id', () => {
  const e = d.estadoInicial(AHORA), luego = AHORA + 3 * 86400000;
  d.ponerAlDia(e, AHORA + 60000);
  assert.equal(e.eventos.length, 500);
  d.ponerAlDia(e, luego);
  assert.ok(e.eventos.length > 500 && e.eventos.length <= d.MAXIMO_EVENTOS);
  assert.equal(new Set(e.eventos.map(x => x.id)).size, e.eventos.length);
  assert.ok(e.eventos.every((x, i) => !i || (x.fecha <= e.eventos[i - 1].fecha && x.id < e.eventos[i - 1].id)));
});
test('dice hace cuánto pasó algo', () => {
  const hace = min => d.haceCuanto(AHORA - min * 60000, AHORA);
  assert.deepEqual([0, 1, 59, 60, 180, 1440, 5000].map(hace), ['hace un momento', 'hace 1 minuto', 'hace 59 minutos', 'hace 1 hora', 'hace 3 horas', 'hace 1 día', 'hace 3 días']);
});
test('los modos deciden si una puerta abierta es alerta', () => {
  const e = d.estadoInicial(AHORA);
  d.cambiarModo(e, 'fuera', AHORA);
  assert.equal(e.eventos.length, 500);
  d.cambiarModo(e, 'apagado', AHORA); d.cambiarPuerta(e, 0, false, AHORA);
  assert.equal(e.eventos[0].tipo, 'acceso');
  d.cambiarModo(e, 'casa', AHORA); d.cambiarPuerta(e, 1, false, AHORA);
  assert.equal(e.eventos[0].tipo, 'alerta');
});
test('la sirena queda registrada como alerta', () => {
  const e = d.estadoInicial(AHORA);
  d.cambiarSirena(e, true, AHORA);
  assert.equal(e.sirena, true); assert.equal(e.eventos[0].tipo, 'alerta');
});
test('las reglas de cada modo mandan sobre los avisos', () => {
  const e = d.estadoInicial(AHORA);
  assert.ok(d.avisaPor(e, 'movimiento'));
  d.cambiarModo(e, 'casa', AHORA); assert.equal(d.avisaPor(e, 'movimiento'), false);
  e.reglas.casa.puertas = false; d.cambiarPuerta(e, 0, false, AHORA);
  assert.equal(e.eventos[0].tipo, 'acceso');
});
test('una puerta olvidada avisa una sola vez', () => {
  const e = d.estadoInicial(AHORA), min = 60000;
  d.cambiarPuerta(e, 2, false, AHORA);
  assert.equal(d.revisarPuertas(e, AHORA + 4 * min).length, 0);
  assert.equal(d.revisarPuertas(e, AHORA + 5 * min).length, 1);
  assert.equal(d.revisarPuertas(e, AHORA + 9 * min).length, 0);
  assert.equal(e.eventos[0].detalle, 'Puerta abierta por más de 5 minutos');
});
test('completa los datos guardados por versiones anteriores', () => {
  const viejo = d.estadoInicial(AHORA);
  viejo.camaras = viejo.camaras.map(({ nombre }) => ({ nombre, activa: false }));
  for (const x of ['modo', 'reglas', 'sonido', 'puertaAbierta', 'sirena']) delete viejo[x];
  const e = d.completar({ ...viejo, armado: false, sensibilidad: 'alta' }, AHORA);
  assert.equal(e.modo, 'apagado'); assert.equal(e.puertaAbierta, 5); assert.ok(e.reglas.casa.puertas);
  assert.deepEqual(e.camaras[0], { nombre: 'Entrada principal', activa: false, detecta: true, sensibilidad: 'alta' });
  assert.equal(e.eventos.length, 500);
});
