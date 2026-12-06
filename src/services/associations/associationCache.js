/**
 * associationCache.js
 * Ultima lista de asociaciones del usuario, guardada en el telefono para poder
 * abrir la app sin conexion. Se borra al cerrar sesion.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

const CACHE_KEY = "@associations_cache";
// AsyncStorage en Android no puede leer filas de mas de 2 MB: un logo grande se
// deja fuera de la copia.
export const MAX_CACHED_LOGO_CHARS = 300000;

function toCacheable(association) {
  const { logo_data: logo, ...rest } = association;
  if (logo && logo.length > MAX_CACHED_LOGO_CHARS) {
    return { ...rest, logo_omitted: true };
  }
  return association;
}

export async function clearCachedAssociations() {
  try {
    await AsyncStorage.removeItem(CACHE_KEY);
  } catch {
    // best-effort
  }
}

// Una lista vacia es una respuesta valida (ya no pertenece a ninguna): borra la
// copia anterior.
export async function saveCachedAssociations(userId, associations) {
  if (!associations?.length) return clearCachedAssociations();
  try {
    await AsyncStorage.setItem(
      CACHE_KEY,
      JSON.stringify({
        userId: String(userId),
        associations: associations.map(toCacheable),
      }),
    );
  } catch {
    // best-effort
  }
}

// Devuelve la lista solo si es de ese usuario; si no hay copia, null.
export async function loadCachedAssociations(userId) {
  try {
    const cached = JSON.parse(await AsyncStorage.getItem(CACHE_KEY));
    if (cached?.userId !== String(userId)) return null;
    return cached.associations?.length ? cached.associations : null;
  } catch {
    return null;
  }
}
