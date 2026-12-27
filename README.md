# LockByte Prima

Simulación de un panel de cámaras de seguridad. No es un sistema de vigilancia real.

- **Materia:** Emprendedores de Negocios, 2025
- **Original:** https://github.com/Rod-Rod-Rod/PROYSMEESTRE3

Esta es la versión mejorada del proyecto original.

## Uso

Los videos de YouTube necesitan un servidor local. Con Python instalado, ejecuta esto en la carpeta y abre http://localhost:8000:

```bash
python -m http.server
```

- **Panel:** estado del sistema, eventos por día y alertas.
- **Cámaras:** cuatro grabaciones de YouTube, con pausa y ampliación. La detección de movimiento es simulada.
- **Eventos:** 500 eventos simulados, con filtros y descarga en CSV.
- **Accesos:** abrir y cerrar puertas. Con el sistema armado, abrir una genera una alerta.
- **Configuración:** sensibilidad y nombres de las cámaras.

Los cambios se guardan solo en el navegador.

## Créditos de los videos

Los cuatro están publicados en YouTube con licencia Creative Commons Atribución (CC BY):

- Entrada principal: [Dollar Stock Video](https://www.youtube.com/watch?v=mDvnlkXQlDM)
- Estacionamiento: [Footage Factory](https://www.youtube.com/watch?v=X_ZjuvtAFgg)
- Techo: [Bieup Hieut](https://www.youtube.com/watch?v=dX3v-U-iNrk)
- Calle: [Karol Majek](https://www.youtube.com/watch?v=MNn9qKG2UFI)

## Pruebas

Requiere Node.js.

```bash
node --test
```
