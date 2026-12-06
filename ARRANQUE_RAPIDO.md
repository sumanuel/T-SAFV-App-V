# T-SAFV-App-V — Arranque Rápido

Última actualización: 2026-10-17

## Stack

- Expo SDK 57, React 19, React Native 0.86.
- Autenticación JWT contra **T-SAFV-API**; sin Firebase para datos (Firebase solo se usa para FCM/push en Android).
- Token JWT en `expo-secure-store`; usuario y asociación activa en AsyncStorage.
- HTTP con `fetch` (`src/services/api/sdk.js`): timeout de 30 s y renovación automática de la sesión; sin Axios.

## URL de la API

Se define en `src/services/api/config.js`. Por defecto apunta a producción
(`https://t-safv.system-meek.com`); la variable `EXPO_PUBLIC_API_URL` la reemplaza.

## Trabajar en local

Requiere PostgreSQL instalado. No usa ni toca la base de producción.

1. En **T-SAFV-API**, levantar la base y la API locales (la primera vez crea la base en `T-SAFV/local-db`):

   ```bash
   npm run local
   ```

2. En otra terminal de **T-SAFV-API**, cargar datos de ejemplo (una sola vez). Los usuarios de prueba están en
   `scripts/local/seed.js`:

   ```bash
   npm run local:seed
   ```

3. En **T-SAFV-App-V**, con el emulador abierto:

   ```bash
   npm run start:local
   ```

   Con un teléfono en la misma red: `npm run local -- --lan` en la API y
   `npm run start:local -- --lan <IP de este equipo>` en la app.

Para apagar la base: `npm run local:stop`.

Si otro proyecto ya usa el puerto 3000, define el mismo puerto libre en **las dos** terminales antes de
arrancar (PowerShell):

```powershell
$env:LOCAL_API_PORT = "3010"
```

No cambies una misma instalación de la app entre local y producción: lo pendiente de enviar sin conexión
se enviaría al otro servidor.

## Instalación y desarrollo

```bash
npm install
npm run start          # expo start (dev client; en Expo Go no hay push)
npm run android        # expo start --android
```

## Validar bundle

```bash
npx expo export --platform android --output-dir .expo-export-check
```

También: `npm test`, `npm run lint` y `npm run format:check` (los mismos pasos que corre la CI). Plan de mejoras en [MEJORAS.md](MEJORAS.md).

## Builds (EAS)

```bash
eas build --profile development --platform android
```

- `google-services.json` no está en git: EAS lo inyecta con la variable de entorno `GOOGLE_SERVICES_JSON` (ver `app.config.js`).
- Cambios en íconos, splash o módulos nativos solo se ven tras un build nuevo.

### Actualizaciones OTA (solo JavaScript y assets)

```bash
eas update --channel production --message "descripción del cambio"
```

El canal debe coincidir con el del build instalado (`eas.json`). Si el cambio toca código nativo, sube `version` en `app.config.js` y haz un build nuevo en lugar de publicar una OTA.

## Estructura

```
App.js                    # Navegación manual por estado (activeScreen) + BackHandler
src/
  context/                # AuthContext (sesión, asociaciones), ThemeContext
  constants/accessControl.js
  utils/                  # responsive.js, dateRange.js, logger.js
  services/
    api/                  # config.js (URL), sdk.js (fetch + refresh), apiClient.js (auth)
    auth/                 # authService, tokenStorage (SecureStore), sessionExpiry
    associations/ propietarios/ fiscales/ vehicles/ traza/
    notifications/        # notificaciones in-app y push
    security/             # bloqueo biométrico
  components/common/      # Header, TabBar, ErrorBoundary, filtros, métricas
  screens/                # Pantallas activas del dominio
```

Para el detalle de pantallas activas y convenciones, ver [AGENTS.md](AGENTS.md) y [ARQUITECTURA.md](ARQUITECTURA.md).
