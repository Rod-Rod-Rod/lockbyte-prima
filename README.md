# LockByte Prima

Simulación de un panel de cámaras de seguridad. No es un sistema de vigilancia real.

- **Materia:** Emprendedores de Negocios, 2025
- **Original:** https://github.com/Rod-Rod-Rod/PROYSMEESTRE3

Esta es la versión mejorada del proyecto original.

## Uso

Abre `index.html` en el navegador. No hay que instalar nada.

- **Panel:** estado del sistema, eventos por día y alertas.
- **Cámaras:** cuatro escenas dibujadas, con pausa, ampliación y captura.
- **Eventos:** 500 eventos simulados, con filtros y descarga en CSV.
- **Accesos:** abrir y cerrar puertas. Con el sistema armado, abrir una genera una alerta.
- **Configuración:** sensibilidad y nombres de las cámaras.

Los cambios se guardan solo en el navegador.

## Pruebas

Requiere Node.js.

```bash
node --test
```
