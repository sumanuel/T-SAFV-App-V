jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

const AsyncStorage = require("@react-native-async-storage/async-storage");
const {
  MAX_CACHED_LOGO_CHARS,
  clearCachedAssociations,
  loadCachedAssociations,
  saveCachedAssociations,
} = require("../../src/services/associations/associationCache");

const list = [{ id: 1, nombre: "Linea Uno", rol: "FISCAL" }];

describe("associationCache", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("devuelve la lista guardada solo a su usuario", async () => {
    await saveCachedAssociations(2, list);

    expect(await loadCachedAssociations("2")).toEqual(list);
    expect(await loadCachedAssociations(3)).toBeNull();
  });

  it("una lista vacia borra la copia anterior", async () => {
    await saveCachedAssociations(2, list);
    await saveCachedAssociations(2, []);

    expect(await loadCachedAssociations(2)).toBeNull();
  });

  it("se borra al cerrar sesion", async () => {
    await saveCachedAssociations(2, list);
    await clearCachedAssociations();

    expect(await loadCachedAssociations(2)).toBeNull();
  });

  it("deja fuera un logo demasiado grande y lo marca", async () => {
    const big = "x".repeat(MAX_CACHED_LOGO_CHARS + 1);
    await saveCachedAssociations(2, [
      { id: 1, logo_data: big },
      { id: 2, logo_data: "pequeno" },
    ]);

    expect(await loadCachedAssociations(2)).toEqual([
      { id: 1, logo_omitted: true },
      { id: 2, logo_data: "pequeno" },
    ]);
  });

  it("una copia ilegible se ignora", async () => {
    await AsyncStorage.setItem("@associations_cache", "{roto");

    expect(await loadCachedAssociations(2)).toBeNull();
  });
});
