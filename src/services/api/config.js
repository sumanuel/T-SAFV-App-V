// Ajusta segun tu entorno:
//  - Emulador Android:  http://10.0.2.2:3000
//  - Dispositivo real:  http://<IP_LOCAL>:3000
//  - iOS Simulator:     http://localhost:3000
//  - local:     http://192.168.1.2:3000
//  - Entorno de producción:     "https://t-safv.system-meek.com"
// Por defecto, produccion. "npm run start:local" define EXPO_PUBLIC_API_URL
// para trabajar contra la API de este equipo.
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || "https://t-safv.system-meek.com";
