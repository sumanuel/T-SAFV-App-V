import { useCallback, useEffect, useRef, useState } from "react";
import {
  listMyVehicles,
  listVehiclesWithCache,
  readCachedUnits,
} from "../services/vehicles/vehicleService";

// Unidades de la asociacion activa: todas para administracion/fiscales, solo las
// propias para el propietario. Recarga al cambiar de asociacion o de rol.
// Sin conexion, administracion/fiscales ven la ultima lista guardada (fromCache)
// para poder seguir registrando fiscalizaciones.
export function useUnits({ token, associationId, isOwner, onError }) {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fromCache, setFromCache] = useState(false);

  // El token se lee por referencia: renovarlo no debe volver a descargar la lista.
  const tokenRef = useRef(token);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    tokenRef.current = token;
    onErrorRef.current = onError;
  });

  const refresh = useCallback(async () => {
    if (!associationId) return;
    setLoading(true);
    try {
      // Con senal mala la red puede tardar 30 s: mientras tanto se muestra la
      // lista guardada.
      const saved = isOwner ? null : await readCachedUnits(associationId);
      if (saved?.length) {
        setVehicles(saved);
        setLoading(false);
      }
      const result = isOwner
        ? { units: await listMyVehicles(tokenRef.current, associationId) }
        : await listVehiclesWithCache(tokenRef.current, associationId);
      setVehicles(result.units);
      setFromCache(Boolean(result.fromCache));
      if (result.failed) onErrorRef.current?.();
    } catch (error) {
      onErrorRef.current?.(error);
    } finally {
      setLoading(false);
    }
  }, [associationId, isOwner]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { vehicles, loading, fromCache, refresh };
}
