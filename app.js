const $ = id => document.getElementById(id);
const CLAVE = 'lockbyte-prima';
const esc = s => String(s).replace(/[&<>"']/g, x => `&#${x.charCodeAt(0)};`);
const fechaCorta = f => new Date(f).toLocaleString('es-GT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
const numero = n => n.toLocaleString('es-GT');

function leerEstado() {
  try {
    const e = JSON.parse(localStorage.getItem(CLAVE));
    if (e?.eventos && e.camaras?.length === 4 && e.puertas?.length === 4) return completar(e, Date.now());
  } catch { /* dato dañado: se crea la demostración de nuevo */ }
  return estadoInicial(Date.now());
}
let estado = leerEstado();
ponerAlDia(estado, Date.now());
const guardar = () => {
  try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch { avisar('No se pudo guardar en este navegador'); }
};

let reloj;
function avisar(texto) {
  $('mensaje').textContent = texto;
  $('mensaje').className = 'visible';
  clearTimeout(reloj);
  reloj = setTimeout(() => { $('mensaje').className = ''; }, 3000);
}

function descargar(url, nombre) {
  const a = document.createElement('a');
  a.href = url; a.download = nombre; a.click();
}

const TRAZOS = {
  movimiento: 'M12 12h.01M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8',
  acceso: 'M6 21V4h12v17M3 21h18M14.5 12.5h.01',
  alerta: 'M12 4 2.8 20h18.4zM12 10v4.5M12 17.2h.01',
  sistema: 'M12 3l7.5 3v5.5c0 4.5-3 8-7.5 9.5-4.5-1.5-7.5-5-7.5-9.5V6zM9 12l2.2 2.2 4-4.2',
  camara: 'M3 7h12v10H3zM15 11l6-3v8l-6-3',
  aviso: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4',
  ajuste: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  credito: 'M5 3h9l5 5v13H5zM9 12h6M9 16h6',
  cerrado: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  abierto: 'M6 11h12v9H6zM8.5 11V7a3.5 3.5 0 0 1 6.8-1.2',
};
const icono = nombre => `<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRAZOS[nombre]}"/></svg>`;
const etiqueta = tipo => `<span class="tipo ${tipo}">${icono(tipo)}${TIPOS[tipo]}</span>`;
const detenerErrorDePlay = () => { /* se pausó antes de cargar, o el error ya se muestra */ };

function ampliar(caja) {
  if (!caja.requestFullscreen) return avisar('Este navegador no permite ampliar');
  caja.requestFullscreen().catch(() => avisar('Este navegador no permite ampliar'));
}
function capturar(v, i) {
  if (v.readyState < 2) return avisar('El video todavía está cargando');
  const lienzo = document.createElement('canvas'), alto = 40;
  lienzo.width = v.videoWidth; lienzo.height = v.videoHeight + alto;
  const x = lienzo.getContext('2d');
  x.fillStyle = '#0f172a'; x.fillRect(0, 0, lienzo.width, lienzo.height);
  x.drawImage(v, 0, alto);
  x.fillStyle = '#e2e8f0'; x.font = '600 18px "Segoe UI", sans-serif';
  x.fillText(estado.camaras[i].nombre, 12, 26, lienzo.width / 2);
  x.textAlign = 'right'; x.fillText(new Date().toLocaleString('es-GT', { hour12: false }), lienzo.width - 12, 26);
  descargar(lienzo.toDataURL('image/png'), `lockbyte-camara-${i + 1}.png`);
  avisar(`Captura guardada: ${estado.camaras[i].nombre}`);
}

function sonar() {
  const audio = sonar.audio ??= new AudioContext();
  audio.resume();
  const tono = audio.createOscillator(), volumen = audio.createGain(), t = audio.currentTime;
  tono.frequency.setValueAtTime(880, t);
  tono.frequency.setValueAtTime(660, t + 0.15);
  volumen.gain.setValueAtTime(0.15, t);
  volumen.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
  tono.connect(volumen).connect(audio.destination);
  tono.start(t); tono.stop(t + 0.4);
}

// La detección es simulada: cada 15 segundos se elige una cámara al azar entre las que detectan.
function vigilar(alCambiar) {
  setInterval(() => {
    if (document.hidden) return;
    const tarde = revisarPuertas(estado, Date.now());
    const posibles = avisaPor(estado, 'movimiento') ? estado.camaras.filter(c => c.activa && c.detecta) : [];
    const c = posibles[Math.floor(Math.random() * posibles.length)];
    const hubo = c && Math.random() <= SENSIBILIDAD[c.sensibilidad];
    if (hubo) agregarEvento(estado, { tipo: 'movimiento', lugar: c.nombre, detalle: 'Movimiento detectado' }, Date.now());
    if (!hubo && !tarde.length) return;
    guardar();
    avisar(tarde.length ? `Sigue abierta: ${tarde.map(p => p.nombre).join(', ')}` : `Movimiento detectado: ${c.nombre}`);
    if (estado.sonido) sonar();
    alCambiar?.(hubo ? estado.camaras.indexOf(c) : -1);
  }, 15000);
}

const botonesModo = () => Object.entries(MODOS).map(([m, nombre]) => `<button type="button" data-modo="${m}" aria-pressed="${m === estado.modo}">${nombre}</button>`).join('');

// Plano: puertas en el orden de PUERTAS y cámaras en el orden de CAMARAS.
// Cada puerta es una hoja que gira sobre su bisagra (x, y). Cada cámara tiene su posición y la zona que cubre.
const PLANO_PUERTAS = [{ x: 148, y: 250, largo: 40, giro: 65 }, { x: 330, y: 318, largo: 76, giro: -35 }, { x: 354, y: 130, largo: 42, giro: 65 }, { x: 96, y: 70, largo: 38, giro: -65 }];
const PLANO_CAMARAS = [
  { x: 206, y: 262, zona: 'M206 262 L118 316 A104 104 0 0 0 262 316Z' },
  { x: 284, y: 176, zona: 'M284 176 L446 176 L446 300 L300 300Z' },
  { x: 165, y: 158, zona: 'M165 158m-78 0a78 78 0 1 0 156 0a78 78 0 1 0-156 0' },
  { x: 250, y: 322, zona: 'M250 322 L60 384 L440 384Z' },
];
function dibujarPlano(elegida) {
  const puertas = PLANO_PUERTAS.map((p, i) => {
    const cerrada = estado.puertas[i].cerrada;
    return `<path class="hueco" d="M${p.x} ${p.y}h${p.largo}"/><path class="hoja ${cerrada ? '' : 'abierta'}" d="M${p.x} ${p.y}h${p.largo}" style="transform-origin:${p.x}px ${p.y}px;transform:rotate(${cerrada ? 0 : p.giro}deg)"/>`;
  }).join('');
  return `<svg viewBox="0 0 480 388" aria-hidden="true">
      <path class="calle" d="M0 336h480v52H0z"/><path class="linea" d="M8 362h464"/>
      <path class="patio" d="M24 20h432v298H24z"/>
      <path class="cajones" d="M312 200v88M354 200v88M396 200v88M438 200v88"/>
      <path class="zona" d="${PLANO_CAMARAS[elegida].zona}"/>
      <path class="muro" d="M60 70h210v180H60zM320 48h112v82H320z"/>
      <path class="muro interior" d="M60 160h84M186 160h84M186 70v90"/>
      <path class="perimetro" pathLength="100" d="M330 318H24V20h432v298h-50"/>
      ${puertas}
      <text x="106" y="212">Casa</text><text x="376" y="94">Bodega</text><text x="375" y="190">Parqueo</text><text x="64" y="380">Calle</text>
    </svg>${PLANO_CAMARAS.map((c, i) => `<button data-camara="${i}" style="left:${c.x / 4.8}%;top:${c.y / 3.88}%" aria-pressed="${i === elegida}" aria-label="Ver cámara ${i + 1}: ${esc(estado.camaras[i].nombre)}" title="${esc(estado.camaras[i].nombre)}">${i + 1}</button>`).join('')}`;
}
const lista = eventos => eventos.map(e => `<li>${etiqueta(e.tipo)}<span><strong>${esc(e.lugar)}</strong>${esc(e.detalle)}</span><time>${fechaCorta(e.fecha)}</time></li>`).join('') || '<li>No hay eventos.</li>';

const PAGINAS = {
  index() {
    let elegida = 1;
    const video = $('camaraVideo');
    const verCamara = () => {
      const c = estado.camaras[elegida];
      $('camaraNombre').textContent = c.nombre;
      video.setAttribute('aria-label', `Grabación: ${c.nombre}`);
      if (video.getAttribute('src') !== VIDEOS[elegida].url) {
        video.src = VIDEOS[elegida].url;
        $('camaraAviso').textContent = 'Cargando la cámara';
      }
      video.parentNode.classList.toggle('pausada', !c.activa);
      if (c.activa) video.play().catch(detenerErrorDePlay);
      else { video.pause(); $('camaraAviso').textContent = 'Esta cámara está en pausa.'; }
    };
    video.muted = true;
    video.onplaying = () => { $('camaraAviso').textContent = ''; };
    video.onerror = () => { $('camaraAviso').textContent = 'No se pudo cargar el video. Revisa tu conexión.'; };

    const pintar = () => {
      const ahora = Date.now();
      const abiertas = estado.puertas.filter(p => !p.cerrada).map(p => p.nombre);
      const dia = filtrarEventos(estado.eventos, { dias: 1 }, ahora);
      const alertas = dia.filter(e => e.tipo === 'alerta').length, ultima = estado.eventos.find(e => e.tipo === 'alerta');
      $('plano').classList.toggle('desarmado', !estado.armado);
      $('tituloEstado').textContent = estado.sirena ? 'Sirena activada' : abiertas.length ? `${abiertas.length === 1 ? 'Puerta abierta' : 'Puertas abiertas'}: ${abiertas.join(', ')}` : 'Todo cerrado';
      $('tituloEstado').className = estado.sirena ? 'alerta' : abiertas.length ? 'pendiente' : '';
      $('detalleEstado').textContent = `${explicarModo(estado)}${ultima ? ` Última alerta ${haceCuanto(ultima.fecha, ahora)}: ${ultima.lugar}.` : ''}`;
      $('modos').innerHTML = botonesModo();
      $('cerrarTodas').disabled = !abiertas.length;
      $('sirena').textContent = estado.sirena ? 'Apagar sirena' : 'Activar sirena';
      $('sirena').className = estado.sirena ? 'encendida' : 'peligro';

      // Los eventos viejos guardan el nombre original de la cámara
      const nombres = [estado.camaras[elegida].nombre, CAMARAS[elegida]];
      const marcas = dia.filter(e => e.tipo === 'movimiento' && nombres.includes(e.lugar));
      $('linea24').innerHTML = `<p>${marcas.length === 1 ? '1 movimiento' : `${marcas.length} movimientos`} en 24 horas${marcas.length ? `, el último ${haceCuanto(marcas[0].fecha, ahora)}` : ''}</p>
        <div aria-hidden="true">${marcas.map(e => `<i style="left:${100 - (ahora - e.fecha) / 864000}%" title="${esc(e.detalle)}, ${fechaCorta(e.fecha)}"></i>`).join('')}</div>
        <p class="extremos" aria-hidden="true"><span>Hace 24 horas</span><span>Hace 12 horas</span><span>Ahora</span></p>`;

      $('selector').innerHTML = estado.camaras.map((c, i) => `<button data-camara="${i}" aria-pressed="${i === elegida}"><b>${i + 1}</b><span>${esc(c.nombre)}${c.activa ? '' : ' (en pausa)'}</span></button>`).join('');
      $('plano').innerHTML = dibujarPlano(elegida);
      $('puertasInicio').innerHTML = estado.puertas.map((p, i) => `<li class="${p.cerrada ? '' : 'abierta'}">${icono(p.cerrada ? 'cerrado' : 'abierto')}<span><strong>${esc(p.nombre)}</strong>${p.cerrada ? 'Cerrada' : 'Abierta'}</span><button data-puerta="${i}" aria-label="${p.cerrada ? 'Abrir' : 'Cerrar'} ${esc(p.nombre)}">${p.cerrada ? 'Abrir' : 'Cerrar'}</button></li>`).join('');

      $('resumen').textContent = `${numero(dia.length)} eventos en 24 horas, ${alertas === 1 ? '1 es alerta' : `${alertas} son alertas`}.`;
      $('actividad').innerHTML = lista(estado.eventos.slice(0, 6));
      const dias = eventosPorDia(estado.eventos, ahora), tope = Math.max(1, ...dias.map(d => d.total));
      $('grafica').innerHTML = `<svg viewBox="0 0 560 290" role="img" aria-label="${dias.map(d => `${new Date(d.fecha).toLocaleDateString('es-GT', { weekday: 'long' })}: ${d.total} eventos, ${d.alertas} alertas`).join('. ')}">${dias.map((d, i) => {
        const alto = n => n / tope * 220, x = i * 80 + 8;
        return `<path class="total" d="M${x} 252v-${alto(d.total)}h64v${alto(d.total)}z"/><path class="alertas" d="M${x} 252v-${alto(d.alertas)}h64v${alto(d.alertas)}z"/><text class="valor" x="${x + 32}" y="${244 - alto(d.total)}">${d.total}</text><text x="${x + 32}" y="278">${i === 6 ? 'Hoy' : new Date(d.fecha).toLocaleDateString('es-GT', { weekday: 'short' })}</text>`;
      }).join('')}</svg>`;
      verCamara();
    };

    $('modos').onclick = e => {
      const { modo } = e.target.dataset;
      if (!modo) return;
      const antes = estado.armado;
      cambiarModo(estado, modo, Date.now());
      guardar(); pintar();
      $('modos').querySelector(`[data-modo="${modo}"]`).focus();
      if (!antes && estado.armado) $('plano').querySelector('.perimetro').classList.add('armando');
    };
    $('cerrarTodas').onclick = () => {
      estado.puertas.forEach((p, i) => cambiarPuerta(estado, i, true, Date.now()));
      guardar(); pintar(); avisar('Todas las puertas están cerradas');
    };
    $('sirena').onclick = () => {
      cambiarSirena(estado, !estado.sirena, Date.now());
      guardar(); pintar(); avisar(estado.sirena ? 'Sirena activada (simulada, no suena)' : 'Sirena apagada');
    };
    $('captura').onclick = () => capturar(video, elegida);
    $('ampliar').onclick = () => ampliar(video.parentNode);
    // Los botones se vuelven a dibujar, así que se devuelve el foco al mismo.
    const alTocar = e => {
      const b = e.target.closest('button');
      if (!b) return;
      const caja = e.currentTarget, { camara, puerta } = b.dataset;
      if (camara !== undefined) elegida = Number(camara);
      if (puerta !== undefined) {
        cambiarPuerta(estado, puerta, !estado.puertas[puerta].cerrada, Date.now());
        guardar();
        avisar(`${estado.puertas[puerta].nombre}: ${estado.eventos[0].detalle.toLowerCase()}`);
      }
      pintar();
      caja.querySelector(camara !== undefined ? `[data-camara="${camara}"]` : `[data-puerta="${puerta}"]`).focus({ preventScroll: true });
    };
    ['selector', 'plano', 'puertasInicio'].forEach(id => { $(id).onclick = alTocar; });

    const hora = () => { $('hora').textContent = new Date().toLocaleString('es-GT', { hour12: false }); };
    hora();
    setInterval(hora, 1000);
    vigilar(i => { pintar(); $('plano').querySelector(`[data-camara="${i}"]`)?.classList.add('detectado'); });
    return pintar;
  },

  camaras() {
    const caja = $('camaras');
    caja.innerHTML = VIDEOS.map(v => `<article><div class="barra"><span class="nombre"></span><time></time></div>
      <div class="video"><video src="${v.url}" muted loop playsinline disablepictureinpicture crossorigin="anonymous"></video><p hidden></p></div>
      <div class="pie"><button data-accion="pausar"></button><button data-accion="ampliar">Ampliar</button><button data-accion="captura">Captura</button></div></article>`).join('');
    const tarjetas = [...caja.children];
    const videos = tarjetas.map(t => t.querySelector('video'));
    videos.forEach(v => {
      v.muted = true;
      v.onerror = () => { v.nextElementSibling.textContent = 'No se pudo cargar el video. Revisa tu conexión.'; v.nextElementSibling.hidden = false; };
    });

    const pintar = () => {
      tarjetas.forEach((t, i) => {
        const c = estado.camaras[i], v = videos[i];
        t.querySelector('.nombre').textContent = c.nombre;
        v.setAttribute('aria-label', `Grabación: ${c.nombre}`);
        t.querySelector('[data-accion=pausar]').textContent = c.activa ? 'Pausar' : 'Reanudar';
        t.classList.toggle('pausada', !c.activa);
        if (!c.activa) v.pause();
        else if (v.paused) v.play().catch(detenerErrorDePlay);
      });
      $('pausarTodas').textContent = estado.camaras.some(c => c.activa) ? 'Pausar todas' : 'Reanudar todas';
    };
    caja.onclick = e => {
      const accion = e.target.dataset.accion;
      if (!accion) return;
      const t = e.target.closest('article'), i = tarjetas.indexOf(t), c = estado.camaras[i];
      if (accion === 'pausar') { c.activa = !c.activa; guardar(); pintar(); }
      if (accion === 'ampliar') ampliar(t.querySelector('.video'));
      if (accion === 'captura') capturar(videos[i], i);
    };
    $('pausarTodas').onclick = () => {
      const activa = !estado.camaras.some(c => c.activa);
      estado.camaras.forEach(c => { c.activa = activa; });
      guardar(); pintar();
    };
    const hora = () => tarjetas.forEach(t => { t.querySelector('time').textContent = new Date().toLocaleString('es-GT', { hour12: false }); });
    hora();
    setInterval(hora, 1000);
    vigilar();
    return pintar;
  },

  eventos() {
    const POR_PAGINA = 25, f = $('filtros');
    let pagina = 0, visibles = [];
    f.tipo.innerHTML += Object.entries(TIPOS).map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
    f.lugar.innerHTML += [...new Set(estado.eventos.map(e => e.lugar))].sort().map(l => `<option>${esc(l)}</option>`).join('');
    f.tipo.value = new URLSearchParams(location.search).get('tipo') || '';
    if (f.tipo.selectedIndex < 0) f.tipo.value = '';
    const pintar = () => {
      visibles = filtrarEventos(estado.eventos, { texto: f.texto.value, tipo: f.tipo.value, lugar: f.lugar.value, dias: Number(f.dias.value) }, Date.now());
      const paginas = Math.max(1, Math.ceil(visibles.length / POR_PAGINA));
      pagina = Math.min(pagina, paginas - 1);
      $('conteo').textContent = visibles.length === 1 ? '1 evento' : `${numero(visibles.length)} eventos`;
      $('filas').innerHTML = visibles.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA)
        .map(e => `<tr><td><time>${fechaCorta(e.fecha)}</time></td><td>${etiqueta(e.tipo)}</td><td>${esc(e.lugar)}</td><td>${esc(e.detalle)}</td></tr>`).join('')
        || '<tr><td colspan="4">Ningún evento coincide. Prueba con otros filtros.</td></tr>';
      $('pagina').textContent = `Página ${pagina + 1} de ${paginas}`;
      $('anterior').disabled = pagina === 0;
      $('siguiente').disabled = pagina === paginas - 1;
      $('csv').disabled = !visibles.length;
    };
    f.oninput = () => { pagina = 0; pintar(); };
    f.onsubmit = e => e.preventDefault();
    $('anterior').onclick = () => { pagina--; pintar(); };
    $('siguiente').onclick = () => { pagina++; pintar(); };
    $('csv').onclick = () => {
      const url = URL.createObjectURL(new Blob(['\ufeff' + eventosACSV(visibles)], { type: 'text/csv' }));
      descargar(url, 'lockbyte-eventos.csv');
      URL.revokeObjectURL(url);
    };
    return pintar;
  },

  accesos() {
    const pintar = () => {
      $('avisoArmado').textContent = `Modo ${MODOS[estado.modo]}: ${avisaPor(estado, 'puertas') ? 'abrir una puerta genera una alerta.' : 'abrir una puerta queda como acceso normal.'}`;
      $('puertas').innerHTML = estado.puertas.map((p, i) => `<article class="${p.cerrada ? '' : 'abierta'}"><h2>${esc(p.nombre)}</h2>
        <p class="situacion">${p.cerrada ? 'Cerrada' : 'Abierta'}</p><p>Desde ${fechaCorta(p.cambio)}</p>
        <button data-puerta="${i}" aria-label="${p.cerrada ? 'Abrir' : 'Cerrar'} ${esc(p.nombre)}">${p.cerrada ? 'Abrir' : 'Cerrar'}</button></article>`).join('');
      $('cerrarTodas').disabled = estado.puertas.every(p => p.cerrada);
      const nombres = estado.puertas.map(p => p.nombre);
      $('historial').innerHTML = lista(estado.eventos.filter(e => nombres.includes(e.lugar)).slice(0, 8));
    };
    $('puertas').onclick = e => {
      const i = e.target.dataset.puerta;
      if (i === undefined) return;
      cambiarPuerta(estado, i, !estado.puertas[i].cerrada, Date.now());
      guardar(); pintar();
      document.querySelector(`[data-puerta="${i}"]`).focus();
    };
    $('cerrarTodas').onclick = () => {
      estado.puertas.forEach((p, i) => cambiarPuerta(estado, i, true, Date.now()));
      guardar(); pintar(); avisar('Todas las puertas están cerradas');
    };
    vigilar(pintar);
    return pintar;
  },

  configuracion() {
    const f = $('ajustes');
    const interruptor = (datos, nombre) => `<input type="checkbox" role="switch" ${datos} aria-label="${nombre}">`;
    $('indice').innerHTML = [['vigilancia', 'sistema', 'Vigilancia'], ['camaras', 'camara', 'Cámaras'], ['puertas', 'acceso', 'Puertas'], ['avisos', 'aviso', 'Avisos'], ['sistema', 'ajuste', 'Sistema'], ['creditosVideos', 'credito', 'Créditos']]
      .map(([id, dibujo, nombre]) => `<a href="#${id}">${icono(dibujo)}${nombre}</a>`).join('');
    // El menú muestra una sola parte; va en la dirección para que funcione "atrás"
    const partes = [...f.querySelectorAll('[data-parte]')];
    const elegirParte = () => {
      const elegida = partes.find(p => `#${p.dataset.parte}` === location.hash) ?? partes[0];
      partes.forEach(p => { p.hidden = p !== elegida; });
      $('indice').querySelectorAll('a').forEach(a => a.setAttribute('aria-current', a.hash === `#${elegida.dataset.parte}`));
    };
    addEventListener('hashchange', elegirParte);
    elegirParte();
    $('reglas').innerHTML = ['casa', 'fuera'].map(m => `<tr><th scope="row">${MODOS[m]}</th>${[['puertas', 'puerta abierta'], ['movimiento', 'movimiento']].map(([que, nombre]) => `<td>${interruptor(`data-modo="${m}" data-que="${que}"`, `${MODOS[m]}: avisar por ${nombre}`)}</td>`).join('')}</tr>`).join('')
      + `<tr><th scope="row">${MODOS.apagado}</th><td colspan="2">No avisa nada</td></tr>`;
    $('listaCamaras').innerHTML = VIDEOS.map((v, i) => `<li data-camara="${i}">
      <label class="nombreCamara">Nombre de la cámara ${i + 1}<input data-campo="nombre" maxlength="30" autocomplete="off"></label>
      <label>Sensibilidad<select data-campo="sensibilidad"><option value="baja">Baja</option><option value="media">Media</option><option value="alta">Alta</option></select></label>
      <label class="llave">Detectar movimiento<input type="checkbox" role="switch" data-campo="detecta"></label>
      <label class="llave">Encendida<input type="checkbox" role="switch" data-campo="activa"></label></li>`).join('');
    $('creditos').innerHTML = VIDEOS.map((v, i) => `<li>${CAMARAS[i]}: <a href="${v.fuente}" target="_blank" rel="noopener">${esc(v.autor)}</a>, ${v.licencia}</li>`).join('');

    const pintar = () => {
      $('modos').innerHTML = botonesModo();
      $('explicaModo').textContent = explicarModo(estado);
      $('reglas').querySelectorAll('input').forEach(x => { x.checked = estado.reglas[x.dataset.modo][x.dataset.que]; });
      [...$('listaCamaras').children].forEach((li, i) => {
        const c = estado.camaras[i];
        li.classList.toggle('apagada', !c.activa);
        li.querySelectorAll('[data-campo]').forEach(x => {
          const { campo } = x.dataset;
          if (x.type === 'checkbox') x.checked = c[campo]; else x.value = c[campo];
          x.disabled = !c.activa && (campo === 'detecta' || campo === 'sensibilidad');
        });
      });
      f.puertaAbierta.value = estado.puertaAbierta;
      f.sonido.checked = estado.sonido;
      const abiertas = estado.puertas.filter(p => !p.cerrada).map(p => p.nombre);
      $('estadoPuertas').textContent = abiertas.length ? `Abiertas: ${abiertas.join(', ')}.` : 'Todas están cerradas.';
      $('registro').textContent = `${numero(estado.eventos.length)} eventos guardados, desde el ${fechaCorta(estado.eventos.at(-1).fecha)}. Al llegar a ${MAXIMO_EVENTOS} se borran los más viejos.`;
    };
    const cambiarNombre = (i, nombre) => {
      if (!nombre) return 'Escribe un nombre para la cámara';
      if (estado.camaras.some((c, j) => j !== i && c.nombre === nombre)) return 'Ya hay una cámara con ese nombre';
      estado.camaras[i].nombre = nombre;
    };
    // Cada cambio se guarda al momento
    f.onchange = ({ target: x }) => {
      const { campo, modo, que } = x.dataset, i = Number(x.closest('[data-camara]')?.dataset.camara);
      let error;
      if (que) estado.reglas[modo][que] = x.checked;
      else if (campo === 'nombre') error = cambiarNombre(i, x.value.trim());
      else if (campo) estado.camaras[i][campo] = x.type === 'checkbox' ? x.checked : x.value;
      else if (x.name === 'sonido') { estado.sonido = x.checked; if (x.checked) sonar(); }
      else if (x.name === 'puertaAbierta') estado.puertaAbierta = Number(x.value);
      if (!error) guardar();
      pintar(); avisar(error || 'Cambio guardado');
    };
    f.onsubmit = e => e.preventDefault();
    $('modos').onclick = e => {
      const { modo } = e.target.dataset;
      if (!modo) return;
      cambiarModo(estado, modo, Date.now());
      guardar(); pintar(); avisar(`Modo: ${MODOS[modo]}`);
      $('modos').querySelector(`[data-modo="${modo}"]`).focus();
    };
    $('probar').onclick = sonar;
    $('restaurar').onclick = () => {
      if (!confirm('¿Restaurar la demostración? Se borrarán tus cambios.')) return;
      estado = estadoInicial(Date.now());
      guardar(); pintar(); avisar('Demostración restaurada');
    };
    return pintar;
  },
};

const pintar = PAGINAS[document.body.dataset.pagina]();
pintar();
guardar();
// Mantiene iguales las pestañas abiertas
addEventListener('storage', e => { if (e.key === CLAVE) { estado = leerEstado(); pintar(); } });
