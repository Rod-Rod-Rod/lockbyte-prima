// Datos simulados de LockByte. Nada de esto viene de cámaras o puertas reales.
const MAXIMO_EVENTOS = 800;
const PUERTAS = ['Puerta principal', 'Portón', 'Bodega', 'Puerta trasera'];
const CAMARAS = ['Entrada principal', 'Estacionamiento', 'Techo', 'Calle'];
// Grabaciones de Wikimedia Commons con licencia libre, en el mismo orden que CAMARAS
const COMMONS = 'https://upload.wikimedia.org/wikipedia/commons';
const VIDEOS = [
  { url: `${COMMONS}/transcoded/e/e3/Traffic_on_a_cobbled_street_-_soundscape.webm/Traffic_on_a_cobbled_street_-_soundscape.webm.480p.vp9.webm`,
    fuente: 'https://commons.wikimedia.org/wiki/File:Traffic_on_a_cobbled_street_-_soundscape.webm', autor: 'Sounds of Changes', licencia: 'CC BY 3.0' },
  { url: `${COMMONS}/transcoded/1/14/BLK-HDPTZ12_Security_Camera_Parking_Lot_Surveillance_Video.webm/BLK-HDPTZ12_Security_Camera_Parking_Lot_Surveillance_Video.webm.480p.vp9.webm`,
    fuente: 'https://commons.wikimedia.org/wiki/File:BLK-HDPTZ12_Security_Camera_Parking_Lot_Surveillance_Video.webm', autor: 'Supercircuits', licencia: 'dominio público' },
  { url: `${COMMONS}/4/42/Jimmy_Spaceman_-_time-lapse_%28geystones_rd%29.webm`,
    fuente: 'https://commons.wikimedia.org/wiki/File:Jimmy_Spaceman_-_time-lapse_(geystones_rd).webm', autor: 'Jimmy Spaceman', licencia: 'CC BY 3.0' },
  { url: `${COMMONS}/transcoded/2/26/E18-Lysaker_%2802%29.ogv/E18-Lysaker_%2802%29.ogv.480p.vp9.webm`,
    fuente: 'https://commons.wikimedia.org/wiki/File:E18-Lysaker_(02).ogv', autor: 'Kjetil_r', licencia: 'dominio público' },
];
const TIPOS = { movimiento: 'Movimiento', acceso: 'Acceso', alerta: 'Alerta', sistema: 'Sistema' };
const MODOS = { casa: 'En casa', fuera: 'Fuera', apagado: 'Sin vigilar' };
const SENSIBILIDAD = { baja: 0.25, media: 0.6, alta: 1 };

function crearAzar(semilla) {
  let s = semilla;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

function crearEventos(cantidad, ahora, semilla = 2025) {
  const azar = crearAzar(semilla);
  const elegir = lista => lista[Math.floor(azar() * lista.length)];
  const eventos = [];
  let fecha = ahora;
  for (let id = cantidad; id > 0; id--) {
    fecha -= Math.round((2 + azar() * 52) * 60000);
    const x = azar();
    let evento;
    if (x < 0.55) evento = { tipo: 'movimiento', lugar: elegir(CAMARAS), detalle: elegir(['Persona detectada', 'Vehículo detectado', 'Movimiento breve']) };
    else if (x < 0.85) evento = { tipo: 'acceso', lugar: elegir(PUERTAS), detalle: elegir(['Puerta abierta con código', 'Puerta cerrada', 'Puerta abierta desde el panel']) };
    else if (x < 0.93) evento = { tipo: 'alerta', lugar: elegir(PUERTAS), detalle: elegir(['Código incorrecto', 'Puerta abierta por más de 5 minutos']) };
    else evento = { tipo: 'sistema', lugar: 'Central', detalle: elegir(['Prueba automática correcta', 'Copia de eventos guardada', 'Conexión restablecida']) };
    eventos.push({ id, fecha, ...evento });
  }
  return eventos;
}

function estadoInicial(ahora) {
  return {
    modo: 'fuera',
    armado: true,
    sirena: false,
    // En casa no avisa el movimiento, para no llenarse de avisos de uno mismo.
    reglas: { casa: { puertas: true, movimiento: false }, fuera: { puertas: true, movimiento: true } },
    puertaAbierta: 5,
    sonido: false,
    camaras: CAMARAS.map(nombre => ({ nombre, activa: true, detecta: true, sensibilidad: 'media' })),
    puertas: PUERTAS.map(nombre => ({ nombre, cerrada: true, cambio: ahora })),
    eventos: crearEventos(500, ahora),
  };
}

// Completa lo guardado por versiones anteriores, que no tenían modos ni ajustes por cámara
function completar(guardado, ahora) {
  const { eventos, camaras, puertas, reglas, ...base } = estadoInicial(ahora);
  const e = { ...base, reglas, ...guardado };
  if (!guardado.modo) e.modo = guardado.armado ? 'fuera' : 'apagado';
  e.camaras = guardado.camaras.map((c, i) => ({ ...camaras[i], sensibilidad: guardado.sensibilidad ?? 'media', ...c }));
  delete e.sensibilidad;
  return e;
}

const avisaPor = (estado, que) => estado.modo !== 'apagado' && estado.reglas[estado.modo][que];

function explicarModo(estado) {
  if (estado.modo === 'apagado') return 'Las cámaras graban, pero nada avisa.';
  const { puertas, movimiento } = estado.reglas[estado.modo];
  if (puertas && movimiento) return 'Avisan las puertas y el movimiento.';
  if (puertas) return 'Avisan las puertas. El movimiento no.';
  return movimiento ? 'Avisa el movimiento. Las puertas no.' : 'Este modo tiene todos los avisos apagados.';
}

// Registra una sola alerta por cada puerta que lleva demasiado tiempo abierta
function revisarPuertas(estado, ahora) {
  if (!estado.puertaAbierta || !avisaPor(estado, 'puertas')) return [];
  const tarde = estado.puertas.filter(p => !p.cerrada && !p.avisada && ahora - p.cambio >= estado.puertaAbierta * 60000);
  for (const p of tarde) {
    p.avisada = true;
    agregarEvento(estado, { tipo: 'alerta', lugar: p.nombre, detalle: `Puerta abierta por más de ${estado.puertaAbierta === 1 ? '1 minuto' : `${estado.puertaAbierta} minutos`}` }, ahora);
  }
  return tarde;
}

// Si pasó tiempo desde la última visita, llena el hueco para que el inicio no salga vacío.
function ponerAlDia(estado, ahora) {
  const ultimo = estado.eventos[0]?.fecha ?? 0;
  if (ahora - ultimo < 2 * 3600000) return;
  const nuevos = crearEventos(500, ahora, (ahora % 2147483646) + 1).filter(e => e.fecha > ultimo);
  const id = estado.eventos[0]?.id ?? 0;
  estado.eventos = [...nuevos.map((e, i) => ({ ...e, id: id + nuevos.length - i })), ...estado.eventos].slice(0, MAXIMO_EVENTOS);
}

function haceCuanto(fecha, ahora) {
  const minutos = Math.max(0, Math.floor((ahora - fecha) / 60000));
  const decir = (n, uno, varios) => `hace ${n} ${n === 1 ? uno : varios}`;
  if (minutos < 1) return 'hace un momento';
  if (minutos < 60) return decir(minutos, 'minuto', 'minutos');
  if (minutos < 1440) return decir(Math.floor(minutos / 60), 'hora', 'horas');
  return decir(Math.floor(minutos / 1440), 'día', 'días');
}

function agregarEvento(estado, evento, ahora) {
  const id = (estado.eventos[0]?.id || 0) + 1;
  estado.eventos = [{ id, fecha: ahora, ...evento }, ...estado.eventos].slice(0, MAXIMO_EVENTOS);
}

function cambiarModo(estado, modo, ahora) {
  if (estado.modo === modo) return;
  estado.modo = modo;
  estado.armado = modo !== 'apagado';
  agregarEvento(estado, { tipo: 'sistema', lugar: 'Central', detalle: `Modo: ${MODOS[modo]}` }, ahora);
}

function cambiarSirena(estado, encendida, ahora) {
  estado.sirena = encendida;
  agregarEvento(estado, { tipo: encendida ? 'alerta' : 'sistema', lugar: 'Central', detalle: encendida ? 'Sirena activada desde el panel' : 'Sirena apagada' }, ahora);
}

function cambiarPuerta(estado, indice, cerrada, ahora) {
  const p = estado.puertas[indice];
  if (p.cerrada === cerrada) return;
  p.cerrada = cerrada;
  p.cambio = ahora;
  p.avisada = false;
  const alerta = !cerrada && avisaPor(estado, 'puertas');
  agregarEvento(estado, {
    tipo: alerta ? 'alerta' : 'acceso',
    lugar: p.nombre,
    detalle: cerrada ? 'Puerta cerrada' : alerta ? 'Puerta abierta durante la vigilancia' : 'Puerta abierta desde el panel',
  }, ahora);
}

function filtrarEventos(eventos, { texto = '', tipo = '', lugar = '', dias = 0 }, ahora) {
  const limpio = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const buscado = limpio(texto.trim());
  return eventos.filter(e => (!tipo || e.tipo === tipo) && (!lugar || e.lugar === lugar)
    && (!dias || e.fecha >= ahora - dias * 86400000)
    && (!buscado || limpio(`${e.lugar} ${e.detalle}`).includes(buscado)));
}

// Eventos por día, del más antiguo a hoy
function eventosPorDia(eventos, ahora, dias = 7) {
  return Array.from({ length: dias }, (_, i) => {
    const inicio = new Date(ahora);
    inicio.setHours(0, 0, 0, 0);
    inicio.setDate(inicio.getDate() - (dias - 1 - i));
    const fin = new Date(inicio);
    fin.setDate(fin.getDate() + 1);
    const delDia = eventos.filter(e => e.fecha >= inicio && e.fecha < fin);
    return { fecha: inicio.getTime(), total: delDia.length, alertas: delDia.filter(e => e.tipo === 'alerta').length };
  });
}

function eventosACSV(eventos) {
  // Las comillas se duplican y se neutralizan las celdas que una hoja de cálculo leería como fórmula.
  const celda = v => `"${String(v).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
  return [['Id', 'Fecha', 'Tipo', 'Lugar', 'Detalle'],
    ...eventos.map(e => [e.id, new Date(e.fecha).toISOString(), TIPOS[e.tipo], e.lugar, e.detalle])]
    .map(f => f.map(celda).join(',')).join('\r\n');
}

if (typeof module !== 'undefined') {
  module.exports = { completar, avisaPor, explicarModo, revisarPuertas, crearEventos, ponerAlDia, haceCuanto, estadoInicial, agregarEvento, cambiarModo, cambiarSirena, cambiarPuerta, filtrarEventos, eventosPorDia, eventosACSV, MAXIMO_EVENTOS };
}
