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
  const e = d.estadoInicial(AHORA); e.armado = false;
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
