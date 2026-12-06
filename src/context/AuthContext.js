/**
 * AuthContext.js
 * JWT-based auth usando T-SAFV-API para login/registro.
 * Expone token, asociaciones y asociacion activa para los modulos del dominio.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  useEffect,
} from "react";
import { Alert } from "react-native";
import {
  apiAcceptInvitation,
  apiGetAssociationCreationAccess,
  apiGetMyInvitations,
  apiLogin,
  apiLogout,
  apiRegister,
  apiRegisterPushToken,
} from "../services/auth/authService";
import { getMyAssociations } from "../services/associations/associationService";
import {
  clearCachedAssociations,
  loadCachedAssociations,
  saveCachedAssociations,
} from "../services/associations/associationCache";
import { setSessionExpiredHandler } from "../services/auth/sessionExpiry";
import {
  resetSessionRefresh,
  setSessionRefreshedHandler,
} from "../services/auth/sessionRefresh";
import {
  getRefreshToken,
  getToken as getStoredToken,
  removeRefreshToken,
  removeToken as removeStoredToken,
  setRefreshToken,
  setToken as saveStoredToken,
} from "../services/auth/tokenStorage";
import { registerForPushNotificationsAsync } from "../services/notifications/pushNotificationService";
import { clearUnitsCache } from "../services/vehicles/vehicleService";
import { logger } from "../utils/logger";
import {
  getProfileForAssociation,
  toAppRole,
} from "../utils/associationAccess";

const AuthContext = createContext();

const AUTH_USER_KEY = "@auth_user";
const ACTIVE_ASSOC_KEY = "@active_association_id";

function mapApiUserToProfile(user) {
  const fullName = [user.nombre, user.apellido]
    .filter(Boolean)
    .join(" ")
    .trim();

  return {
    uid: String(user.id),
    fullName,
    email: user.email || "",
    phone: user.telefono || "",
    role: toAppRole(user.rol),
    associationCreationAccess: user.association_creation_access || null,
    status: "active",
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

export function AuthProvider({ children }) {
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [token, setToken] = useState(null);
  const [associations, setAssociations] = useState([]);
  const [activeAssociationId, setActiveAssociationIdState] = useState(null);
  const [pendingInvitation, setPendingInvitation] = useState(null);
  const [associationsLoadError, setAssociationsLoadError] = useState(false);

  const activeAssociation = useMemo(
    () =>
      associations.find((a) => String(a.id) === String(activeAssociationId)) ||
      associations[0] ||
      null,
    [associations, activeAssociationId],
  );

  // Perfil que ven las pantallas: con el rol de la asociacion activa.
  const profile = useMemo(
    () => getProfileForAssociation(userProfile, activeAssociation),
    [userProfile, activeAssociation],
  );

  // Cambia al cerrar sesion: una carga que responda despues se descarta.
  const sessionRef = useRef(0);

  const applyAssociations = useCallback((list, savedId) => {
    const match = list.find((a) => String(a.id) === String(savedId));
    setAssociations(list);
    setActiveAssociationIdState((match || list[0])?.id ?? null);
  }, []);

  const loadAssociations = useCallback(
    async (authToken, userId) => {
      if (!authToken) return;
      const session = sessionRef.current;
      try {
        const [data, access, invitations] = await Promise.all([
          getMyAssociations(authToken),
          apiGetAssociationCreationAccess(),
          apiGetMyInvitations(),
        ]);
        const savedId = await AsyncStorage.getItem(ACTIVE_ASSOC_KEY);
        if (session !== sessionRef.current) return;
        saveCachedAssociations(userId, data);
        setAssociationsLoadError(false);
        const hasAssociations = Boolean(data && data.length > 0);
        const hasPendingInvitation = Boolean(
          invitations && invitations.length > 0,
        );
        setPendingInvitation((invitations || [])[0] || null);
        setUserProfile((current) =>
          current
            ? {
                ...current,
                associationCreationAccess: access || null,
                // Sin asociaciones activas pero con invitacion pendiente: mostrar
                // AccessStatusScreen para que el usuario la vea y pueda aceptarla.
                status:
                  !hasAssociations && hasPendingInvitation
                    ? "missing"
                    : "active",
              }
            : current,
        );
        applyAssociations(data || [], savedId);
      } catch (error) {
        if (session !== sessionRef.current) return;
        // Lo que ya este en pantalla (p. ej. la copia guardada) se conserva.
        logger.error("Error loading associations:", error);
        setAssociationsLoadError(true);
      }
    },
    [applyAssociations],
  );

  // Registra el push token del dispositivo en el backend (silencioso: no debe
  // bloquear ni romper el flujo de login si falla o el usuario no dio permiso).
  const syncPushToken = useCallback(() => {
    (async () => {
      try {
        const pushToken = await registerForPushNotificationsAsync();
        if (!pushToken) {
          logger.debug("[push] sin token, no se llama al backend");
          return;
        }
        logger.debug("[push] enviando token al backend...");
        await apiRegisterPushToken(pushToken);
        logger.debug("[push] token registrado en el backend con exito");
      } catch (error) {
        logger.error("[push] No se pudo registrar el push token:", error);
      }
    })();
  }, []);

  const setActiveAssociationId = useCallback(async (id) => {
    setActiveAssociationIdState(id);
    if (id) {
      await AsyncStorage.setItem(ACTIVE_ASSOC_KEY, String(id));
    }
  }, []);

  const refreshAssociations = useCallback(async () => {
    if (token) await loadAssociations(token, authUser?.id);
  }, [token, authUser?.id, loadAssociations]);

  const syncCurrentUserProfile = useCallback(async (patch) => {
    let nextUser = null;

    setAuthUser((current) => {
      if (!current) {
        return current;
      }

      nextUser = {
        ...current,
        nombre: patch?.nombre ?? current.nombre,
        apellido: patch?.apellido ?? current.apellido,
        email: patch?.email ?? current.email,
        telefono: patch?.telefono ?? current.telefono,
        rif_cedula: patch?.rif_cedula ?? current.rif_cedula,
        direccion: patch?.direccion ?? current.direccion,
      };

      return nextUser;
    });

    if (!nextUser) {
      return;
    }

    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(nextUser));
    setUserProfile((profile) => {
      if (!profile) {
        return profile;
      }

      const mapped = mapApiUserToProfile(nextUser);
      return {
        ...mapped,
        associationCreationAccess: profile.associationCreationAccess,
      };
    });
  }, []);

  // Notificacion global de sesion vencida (token 401): cierra sesion en vez de
  // dejar a la app en un estado inconsistente (ej: pantalla de crear/activar
  // prueba pese a que el usuario ya tiene asociacion).
  const signOutUserRef = useRef(null);
  useEffect(() => {
    setSessionExpiredHandler(() => {
      Alert.alert(
        "Sesión expirada",
        "Tu sesión ha expirado. Por favor inicia sesión nuevamente.",
      );
      signOutUserRef.current?.();
    });
    return () => setSessionExpiredHandler(null);
  }, []);

  // Cuando la sesion se renueva en segundo plano (refresh token), se actualiza
  // el token en memoria y el usuario persistido; el resto del estado no cambia.
  useEffect(() => {
    setSessionRefreshedHandler(({ token: freshToken, user }) => {
      setToken(freshToken);
      if (user) {
        AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(user)).catch(
          () => {},
        );
      }
    });
    return () => setSessionRefreshedHandler(null);
  }, []);

  // Restaurar sesion desde AsyncStorage
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const [storedToken, userJson] = await Promise.all([
          getStoredToken(),
          AsyncStorage.getItem(AUTH_USER_KEY),
        ]);

        if (storedToken && userJson) {
          const user = JSON.parse(userJson);
          setToken(storedToken);
          setAuthUser(user);
          setUserProfile(mapApiUserToProfile(user));
          // Con copia guardada se entra de inmediato, sin esperar a la red.
          const cached = await loadCachedAssociations(user.id);
          if (cached) {
            applyAssociations(
              cached,
              await AsyncStorage.getItem(ACTIVE_ASSOC_KEY),
            );
            setAuthReady(true);
          }
          await loadAssociations(storedToken, user.id);
          syncPushToken();
        }
      } catch (error) {
        logger.error("Error restoring session:", error);
      } finally {
        setAuthReady(true);
      }
    };

    restoreSession();
  }, [applyAssociations, loadAssociations, syncPushToken]);

  const signIn = async ({ email, password }) => {
    setAuthBusy(true);
    try {
      const {
        token: jwt,
        refresh_token: refreshJwt,
        user,
      } = await apiLogin({ email, password });
      resetSessionRefresh();
      await Promise.all([
        saveStoredToken(jwt),
        refreshJwt ? setRefreshToken(refreshJwt) : removeRefreshToken(),
        AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(user)),
      ]);
      setToken(jwt);
      setAuthUser(user);
      setUserProfile(mapApiUserToProfile(user));
      await loadAssociations(jwt, user.id);
      syncPushToken();
    } finally {
      setAuthBusy(false);
    }
  };

  const signUp = async ({ fullName, phone, email, password }) => {
    setAuthBusy(true);
    try {
      const parts = (fullName || "").trim().split(/\s+/);
      const nombre = parts[0] || "";
      const apellido = parts.slice(1).join(" ");

      await apiRegister({
        nombre,
        apellido,
        email,
        password,
        telefono: phone || "",
      });

      const {
        token: jwt,
        refresh_token: refreshJwt,
        user,
      } = await apiLogin({ email, password });
      resetSessionRefresh();
      await Promise.all([
        saveStoredToken(jwt),
        refreshJwt ? setRefreshToken(refreshJwt) : removeRefreshToken(),
        AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(user)),
      ]);
      setToken(jwt);
      setAuthUser(user);
      setUserProfile(mapApiUserToProfile(user));
      await loadAssociations(jwt, user.id);
      syncPushToken();
    } finally {
      setAuthBusy(false);
    }
  };

  const signOutUser = async () => {
    sessionRef.current += 1;
    setAuthBusy(true);
    try {
      const refreshJwt = await getRefreshToken().catch(() => null);
      if (refreshJwt) apiLogout(refreshJwt);
      resetSessionRefresh();
      await Promise.all([
        clearUnitsCache(),
        clearCachedAssociations(),
        removeStoredToken(),
        removeRefreshToken(),
        AsyncStorage.removeItem(AUTH_USER_KEY),
        AsyncStorage.removeItem(ACTIVE_ASSOC_KEY),
      ]);
      setToken(null);
      setAuthUser(null);
      setUserProfile(null);
      setAssociations([]);
      setActiveAssociationIdState(null);
      setAssociationsLoadError(false);
    } finally {
      setAuthBusy(false);
    }
  };
  signOutUserRef.current = signOutUser;

  const activateInvitation = async () => {
    throw new Error("Activación por invitación no disponible en esta versión.");
  };

  const acceptPendingInvitation = async () => {
    if (!pendingInvitation?.token_invitacion) {
      throw new Error("No hay invitaciones pendientes para aceptar.");
    }

    setAuthBusy(true);
    try {
      await apiAcceptInvitation(pendingInvitation.token_invitacion);
      await loadAssociations(token, authUser?.id);
    } finally {
      setAuthBusy(false);
    }
  };

  const value = useMemo(
    () => ({
      activateInvitation,
      acceptPendingInvitation,
      activeAssociation,
      activeAssociationId: activeAssociation?.id ?? null,
      associations,
      associationsLoadError,
      authBusy,
      authReady,
      authUser,
      pendingInvitation,
      refreshAssociations,
      setActiveAssociationId,
      signIn,
      signOutUser,
      signUp,
      syncCurrentUserProfile,
      token,
      userProfile: profile,
    }),
    [
      activeAssociation,
      associations,
      associationsLoadError,
      authBusy,
      authReady,
      authUser,
      pendingInvitation,
      refreshAssociations,
      setActiveAssociationId,
      syncCurrentUserProfile,
      token,
      profile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
