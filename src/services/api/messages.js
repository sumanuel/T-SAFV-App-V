// Mensajes que la API todavia envia en ingles. Se traducen en la app para que
// tambien funcione contra el servidor ya desplegado.
const TRANSLATIONS = {
  "Invalid credentials": "Correo o contraseña incorrectos.",
  "User not found": "No hay ninguna cuenta con ese correo.",
  "Authentication token required": "Inicia sesión para continuar.",
  "Invalid or expired token": "Tu sesión venció. Inicia sesión de nuevo.",
  "Association not found": "No se encontró la asociación.",
  "Member not found": "No se encontró el miembro.",
  "Unidad not found": "No se encontró la unidad.",
  "Invitation not found": "No se encontró la invitación.",
  "Invalid role": "El rol no es válido.",
  "Invalid estado": "El estado no es válido.",
  "Missing association or user": "Falta indicar la asociación o el usuario.",
  "Forbidden: Admins only": "Solo un administrador puede hacer esto.",
  "Forbidden: Admins only for this association":
    "Solo un administrador de esta asociación puede hacer esto.",
  "Forbidden: Members only for this association":
    "No perteneces a esta asociación.",
  "Forbidden: Propietarios only": "Solo un propietario puede hacer esto.",
  "Forbidden: Only the association creator can update this data":
    "Solo quien creó la asociación puede cambiar estos datos.",
};

const GENERIC_ERROR = "No se pudo completar la operación. Intenta de nuevo.";

// Errores internos del tipo "Error creating member" (gerundio en ingles; los
// mensajes en español terminan en -ando o -endo y no coinciden).
const ENGLISH_SERVER_ERROR = /^Error [a-z]+ing\b/;

export function translateApiMessage(message) {
  if (typeof message !== "string") return message;
  if (Object.prototype.hasOwnProperty.call(TRANSLATIONS, message))
    return TRANSLATIONS[message];
  return ENGLISH_SERVER_ERROR.test(message) ? GENERIC_ERROR : message;
}
