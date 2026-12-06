/**
 * recordDefaults.js
 * Lo que este telefono recuerda para agilizar el registro: ultimo origen y
 * destino, y las pasadas recientes (para avisar de repetidas sin conexion).
 * Se guarda por usuario y asociacion: un telefono puede ser compartido.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import sdk from "../api/sdk";
import { rememberPass } from "../../utils/fiscalRecord";

const storageKey = (userId, asociacionId) =>
  `@record_defaults_${userId}_${asociacionId}`;

export async function loadRecordDefaults(userId, asociacionId) {
  try {
    const raw = await AsyncStorage.getItem(storageKey(userId, asociacionId));
    return (raw && JSON.parse(raw)) || {};
  } catch {
    return {};
  }
}

// Nunca lanza: es una comodidad y no debe afectar el guardado del registro.
export async function saveRecordDefaults(
  userId,
  asociacionId,
  { origen, destino, unidadId, capturedAt },
) {
  try {
    const current = await loadRecordDefaults(userId, asociacionId);
    await AsyncStorage.setItem(
      storageKey(userId, asociacionId),
      JSON.stringify({
        origen: origen || current.origen || "",
        destino: destino || current.destino || "",
        passes: rememberPass(current.passes, unidadId, capturedAt),
      }),
    );
  } catch {
    // best-effort
  }
}

// Punto de control asignado al fiscal; "" si no tiene o no hay conexion.
export async function getControlPoint(token, asociacionId, userId) {
  const res = await sdk.getAssociationMembers(token, asociacionId);
  if (res.status !== 200) return "";
  const me = (res.data || []).find((m) => String(m.id) === String(userId));
  return me?.punto_control || "";
}
