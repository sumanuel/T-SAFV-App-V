import { translateApiMessage } from "../../src/services/api/messages";

describe("translateApiMessage", () => {
  it("traduce los mensajes conocidos de la API", () => {
    expect(translateApiMessage("Invalid credentials")).toBe(
      "Correo o contraseña incorrectos.",
    );
    expect(translateApiMessage("Member not found")).toBe(
      "No se encontró el miembro.",
    );
  });

  it("los errores internos en ingles usan un texto general", () => {
    for (const message of [
      "Error creating member",
      "Error logging in",
      "Error fetching owner units",
    ]) {
      expect(translateApiMessage(message)).toBe(
        "No se pudo completar la operación. Intenta de nuevo.",
      );
    }
  });

  it("no toca los mensajes en español ni los valores que no son texto", () => {
    for (const message of [
      "El RIF ya está registrado.",
      "Error cambiando estado de membresía",
      "Error subiendo la foto",
      "constructor",
    ]) {
      expect(translateApiMessage(message)).toBe(message);
    }
    expect(translateApiMessage(undefined)).toBeUndefined();
  });
});
