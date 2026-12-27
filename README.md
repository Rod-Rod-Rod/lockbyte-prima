# LockByte Prima

Simulación de un panel de cámaras de seguridad. No es un sistema de vigilancia real.

- **Materia:** Emprendedores de Negocios, 2025
- **Original:** https://github.com/Rod-Rod-Rod/PROYSMEESTRE3

Esta es la versión mejorada del proyecto original.

## Uso

Abre `index.html` en el navegador. No hay que instalar nada, pero los videos necesitan internet.

- **Inicio:** cámara principal, línea de movimiento de 24 horas, plano con puertas, modos (En casa, Fuera, Sin vigilar), actividad reciente y gráfica de la semana.
- **Cámaras:** cuatro grabaciones con pausa, ampliación y captura. La detección de movimiento es simulada.
- **Eventos:** 500 eventos simulados, con filtros y descarga en CSV.
- **Accesos:** abrir y cerrar puertas. En los modos En casa y Fuera, abrir una genera una alerta.
- **Configuración:** modo y qué avisa en cada uno, ajustes por cámara, aviso de puerta abierta y sonido.

Los cambios se guardan solo en el navegador.

## Créditos de los videos

Son grabaciones de Wikimedia Commons:

- Entrada principal: [Sounds of Changes](https://commons.wikimedia.org/wiki/File:Traffic_on_a_cobbled_street_-_soundscape.webm), CC BY 3.0
- Estacionamiento: [Supercircuits](https://commons.wikimedia.org/wiki/File:BLK-HDPTZ12_Security_Camera_Parking_Lot_Surveillance_Video.webm), dominio público
- Techo: [Jimmy Spaceman](https://commons.wikimedia.org/wiki/File:Jimmy_Spaceman_-_time-lapse_(geystones_rd).webm), CC BY 3.0
- Calle: [Kjetil_r](https://commons.wikimedia.org/wiki/File:E18-Lysaker_(02).ogv), dominio público

## Pruebas

Requiere Node.js.

```bash
node --test
```
