// Reglas del registro de fiscalizacion (sin React, para poder probarlas).
export const RECENT_PASS_MINUTES = 10;
const MAX_PASSENGERS = 999;
const MINUTE_MS = 60000;

// Botones - y +: el campo es texto porque tambien se puede escribir.
export function stepPassengers(value, delta) {
  const current = Number.parseInt(value, 10) || 0;
  return String(Math.min(Math.max(current + delta, 0), MAX_PASSENGERS));
}

// Puestos de la unidad si los pasajeros los superan; si no, null.
export function exceededSeats(pasajeros, unit) {
  const seats = Number(unit?.numero_puestos);
  return seats > 0 && Number(pasajeros) > seats ? seats : null;
}

// Minutos desde la ultima pasada conocida de la unidad, solo si fue hace poco.
// Compara lo que dice el servidor con lo registrado en este telefono, que es lo
// unico que hay sin conexion.
export function recentPassMinutes(unit, localPasses, now = Date.now()) {
  const times = [unit?.ultima_fiscalizacion_fecha, localPasses?.[unit?.id]]
    .map((value) => Date.parse(value))
    .filter(Number.isFinite);
  if (!times.length) return null;

  const minutes = Math.floor((now - Math.max(...times)) / MINUTE_MS);
  // Una hora algo adelantada (relojes distintos) cuenta como "recien".
  if (Math.abs(minutes) >= RECENT_PASS_MINUTES) return null;
  return Math.max(minutes, 0);
}

export function recentPassMessage(minutes) {
  const when = minutes < 1 ? "hace menos de un minuto" : `hace ${minutes} min`;
  return `Esta unidad ya se fiscalizó ${when}. Revisa que no sea un registro repetido.`;
}

// Agrega una pasada a las recordadas y olvida las que ya no sirven para avisar.
export function rememberPass(passes, unitId, capturedAt, now = Date.now()) {
  const recent = Object.entries(passes || {}).filter(
    ([, time]) => now - Date.parse(time) < RECENT_PASS_MINUTES * MINUTE_MS,
  );
  return { ...Object.fromEntries(recent), [unitId]: capturedAt };
}
