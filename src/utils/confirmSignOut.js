import { Alert } from "react-native";

// Pide confirmacion antes de cerrar sesion: sin conexion no se puede volver a
// entrar, y un toque accidental dejaria al fiscal fuera de la app.
export function confirmSignOut(onSignOut) {
  Alert.alert(
    "Cerrar sesión",
    "Para volver a entrar necesitarás conexión a internet y tu contraseña.",
    [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Cerrar sesión",
        style: "destructive",
        onPress: () => onSignOut?.(),
      },
    ],
  );
}
