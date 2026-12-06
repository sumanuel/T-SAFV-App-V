# PLAN-003 — Mejoras operativas y visuales

Estado: **plan aprobado para trabajar en local**. Fecha: 2026-12-05.

La app responde a **qué unidad pasó, cuándo, con quién y con cuántos pasajeros**. El plan busca que el
fiscal registre más rápido y que la asociación saque conclusiones de esos datos.

## Cómo se trabaja

- Todo se desarrolla y prueba **en local** (ver «Trabajar en local» en [ARRANQUE_RAPIDO.md](../../ARRANQUE_RAPIDO.md)).
  La base de producción no se toca.
- Una rama por fase (`feature/...`) en cada repositorio afectado. Commit y subida solo cuando se pida.
- Cada fase termina con: tests, lint, formato, export de Android y revisión en el emulador.
- «App» = solo la aplicación. «API» = además requiere cambios y despliegue del servidor.
  «Build» = requiere compilar un APK nuevo (no llega por actualización OTA).

## Fase 0 — Base (antes de sumar funciones)

- [x] 0.1 Entorno local: base propia, API local, datos de ejemplo y app apuntando a local.
- [x] 0.2 Ver la app funcionando en el emulador (compilación de desarrollo, hecha desde una copia en
      `C:\tsafv-build\app`; solo hace falta repetirla si cambian módulos nativos).
- [x] 0.3 Revisar en local lo ya entregado: fotos, incidencias, sin conexión, tildes y mejoras de uso.
      Revisado: acceso, Inicio, Propietarios, Fiscales, Traza, Incidencias (lista y detalle), Más, registro con foto
      y envío sin conexión (llega una sola vez, con su foto y la hora de captura).
  - [x] El perfil salía de `usuarios.rol` (global); ahora usa el rol de la asociación activa.
  - [x] El acceso fallido y otros mensajes de la API salían en inglés.
  - [x] «Cerrar sesión» no pedía confirmación.
  - [x] La lista de propietarios mostraba el botón rojo de eliminar (queda en el detalle; falta verlo como administrador).
  - [x] `scripts/local/seed.js` (API) dejaba las cuentas con rol global `ADMIN`.
  - [x] Una respuesta `200` que no era JSON (portal de la red, otro servidor) se tomaba como «enviado»: la
        fiscalización salía de la cola y se borraba la foto. Ahora cuenta como sin conexión.
  - [x] Sin conexión, Inicio decía «Sin unidades»; ahora muestra las guardadas y permite fiscalizar.
  - [x] Al **abrir** la app sin conexión no cargaba la asociación y no se podía registrar nada. Ahora entra con la
        última lista guardada en el teléfono (se borra al cerrar sesión) y muestra las unidades sin esperar a la red.
- [ ] 0.4 **Límite de peticiones de la API** (API, S). Hoy son 100 cada 15 minutos por IP y la API está detrás de
      Cloudflare sin `trust proxy`, así que es probable que varios usuarios compartan el mismo cupo. Con las fotos,
      una sola pantalla de Traza puede gastar decenas de peticiones. Verificar en el servidor y ajustar.
      La variable `RATE_LIMIT_MAX` ya permite cambiar el número (por defecto sigue en 100).
- [ ] 0.5 Desplegar la API pendiente (carpeta `t-safv-api\20261203`; falta saber cómo se reinicia) y compilar la 1.1.0.

## Fase 1 — Registro ágil y avisos (App)

- [x] 1.1 Origen y destino recordados: se propone el último usado en este teléfono (por usuario y asociación); la
      primera vez, el origen es el punto de control del fiscal.
- [x] 1.2 Pasajeros con botones − y +, además de poder escribirlos.
- [x] 1.3 Aviso si los pasajeros superan los puestos de la unidad (se puede guardar igual).
- [x] 1.4 Aviso si la unidad ya se fiscalizó en los últimos 10 minutos. Sin conexión se compara con lo guardado en
      el teléfono.
- [x] 1.5 Pantalla de registro para usar en la calle: cabecera baja, números grandes y Guardar siempre a la vista.
- [ ] 1.6 Probar en un teléfono real (con el teclado completo y a pleno sol). El emulador solo mostró el teclado
      flotante. El tema oscuro ya se revisó en el emulador.
- [ ] 1.7 **Pendiente de aprobar:** con señal mala, «Guardar» se queda esperando hasta 30 segundos antes de dejar la
      fiscalización en cola. Propuesta: guardarla en el teléfono al instante y enviarla en segundo plano.

Listo cuando: un fiscal registra una pasada habitual tocando solo pasajeros y Guardar (comprobado en el emulador).

## Fase 2 — Inicio informativo y estilo (App)

- [ ] 2.1 Resumen del día: fiscalizaciones, pasajeros, incidencias abiertas y unidades sin pasar.
- [ ] 2.2 Estado en cada tarjeta de unidad: «pasó hoy» (con la hora) o «pendiente»; tarjetas más compactas.
- [ ] 2.3 Cabeceras más bajas en todas las pantallas.
- [ ] 2.4 Vista del propietario: sus unidades con la última pasada y los pasajeros del día.
- [ ] 2.5 Exportar Traza como **archivo CSV** (abre en Excel) en vez de texto dentro del mensaje.
      PDF queda para la fase 5 (requiere Build).

## Fase 3 — Listas de choferes, rutas y puntos de control (API)

- [ ] 3.1 Tablas y pantallas de administración: choferes, rutas y puntos de control.
- [ ] 3.2 En el registro, elegir de la lista en vez de escribir; permitir «otro».
- [ ] 3.3 Asociar el texto ya guardado a las listas sin perder el historial.

Va antes de los reportes: sin listas, un mismo nombre aparece escrito de varias formas.

## Fase 4 — Intervalos entre unidades (API) · depende de la pregunta A

- [ ] 4.1 Al registrar: cuánto hace que pasó la unidad anterior por ese punto. Los datos ya existen
      (`punto_control` y `fecha_hora_registro`).
- [ ] 4.2 Tablero por punto de control: últimas pasadas y tiempo transcurrido.
- [ ] 4.3 Si hay intervalo mínimo o turnos de salida: avisos cuando no se cumplan.

## Fase 5 — Reportes por período (API)

- [ ] 5.1 Viajes y pasajeros por unidad, chofer, ruta y fiscal, entre dos fechas.
- [ ] 5.2 Gráficos simples en la app.
- [ ] 5.3 Compartir el reporte en CSV y PDF (PDF: Build).

## Fase 6 — Vencimiento de documentos (API)

- [ ] 6.1 Fechas de vencimiento de póliza RCV, licencia del chofer y revisiones (hoy se guarda el número de
      póliza, no cuándo vence).
- [ ] 6.2 Lista de «por vencer» y «vencidos», y marca visible en la unidad.
- [ ] 6.3 Avisos automáticos (requiere una tarea programada en el servidor; por verificar si el hosting la permite).

## Fase 7 — Código QR por unidad (App + Build)

- [ ] 7.1 Generar e imprimir el QR de cada unidad.
- [ ] 7.2 Escanear y abrir el registro de esa unidad (`expo-camera`).

## Fase 8 — Cuotas y multas (API) · solo si la respuesta a B es sí

Se diseña aparte cuando se sepa qué se cobra, a quién, en qué moneda y cómo se confirma un pago.

## Pendientes anteriores

- Crear una incidencia desde una fiscalización (`registro_id`).
- Paginación de la lista de incidencias.
- Cambiar la navegación manual (MEJORAS.md 2.4).
- Confirmar la conservación de fotos (hoy provisional: 90 días y 12 meses) y los tipos de incidencia y permisos.

## Preguntas abiertas

| | Pregunta | Afecta |
| --- | --- | --- |
| A | ¿Los fiscales controlan intervalos o turnos de salida? ¿Cada cuánto debe salir una unidad? | Fase 4 |
| B | ¿La asociación cobra cuotas o multas a los propietarios? | Fase 8 |
| C | ¿Los choferes deben ser usuarios de la app o solo datos que se eligen de una lista? | Fase 3 |
