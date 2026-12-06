jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
jest.mock("../../src/services/api/sdk", () => ({
  __esModule: true,
  default: { getAssociationMembers: jest.fn() },
}));

const AsyncStorage = require("@react-native-async-storage/async-storage");
const sdk = require("../../src/services/api/sdk").default;
const {
  getControlPoint,
  loadRecordDefaults,
  saveRecordDefaults,
} = require("../../src/services/fiscales/recordDefaults");
const {
  exceededSeats,
  recentPassMinutes,
  recentPassMessage,
  rememberPass,
  stepPassengers,
} = require("../../src/utils/fiscalRecord");

const NOW = Date.parse("2026-12-05T12:00:00.000Z");
const ago = (minutes) => new Date(NOW - minutes * 60000).toISOString();

describe("stepPassengers", () => {
  it("suma y resta partiendo de vacio", () => {
    expect(stepPassengers("", 1)).toBe("1");
    expect(stepPassengers("12", 1)).toBe("13");
    expect(stepPassengers("12", -1)).toBe("11");
  });

  it("no baja de 0 ni pasa de 999", () => {
    expect(stepPassengers("0", -1)).toBe("0");
    expect(stepPassengers("999", 1)).toBe("999");
  });
});

describe("exceededSeats", () => {
  it("devuelve los puestos solo cuando se superan", () => {
    expect(exceededSeats("33", { numero_puestos: 32 })).toBe(32);
    expect(exceededSeats("32", { numero_puestos: 32 })).toBeNull();
  });

  it("sin puestos conocidos no avisa", () => {
    expect(exceededSeats("90", {})).toBeNull();
    expect(exceededSeats("90", null)).toBeNull();
  });
});

describe("recentPassMinutes", () => {
  it("usa la pasada mas reciente entre el servidor y el telefono", () => {
    const unit = { id: 4, ultima_fiscalizacion_fecha: ago(40) };
    expect(recentPassMinutes(unit, { 4: ago(3) }, NOW)).toBe(3);
    expect(
      recentPassMinutes({ id: 4, ultima_fiscalizacion_fecha: ago(2) }, {}, NOW),
    ).toBe(2);
  });

  it("desde los 10 minutos, o sin datos, no avisa", () => {
    expect(recentPassMinutes({ id: 4 }, { 4: ago(10) }, NOW)).toBeNull();
    expect(recentPassMinutes({ id: 4 }, undefined, NOW)).toBeNull();
    expect(recentPassMinutes(null, { 4: ago(1) }, NOW)).toBeNull();
  });

  it("una hora algo adelantada cuenta como recien", () => {
    expect(recentPassMinutes({ id: 4 }, { 4: ago(-2) }, NOW)).toBe(0);
    expect(recentPassMinutes({ id: 4 }, { 4: ago(-60) }, NOW)).toBeNull();
  });

  it("redacta el aviso", () => {
    expect(recentPassMessage(0)).toContain("hace menos de un minuto");
    expect(recentPassMessage(7)).toContain("hace 7 min");
  });
});

describe("rememberPass", () => {
  it("agrega la pasada y olvida las viejas", () => {
    expect(rememberPass({ 1: ago(30), 2: ago(5) }, 3, ago(0), NOW)).toEqual({
      2: ago(5),
      3: ago(0),
    });
  });
});

describe("recordDefaults", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  it("recuerda origen y destino por usuario y asociacion", async () => {
    await saveRecordDefaults(2, 1, {
      origen: "Terminal",
      destino: "Mercado",
      unidadId: 4,
      capturedAt: new Date().toISOString(),
    });

    expect(await loadRecordDefaults(2, 1)).toMatchObject({
      origen: "Terminal",
      destino: "Mercado",
    });
    expect(await loadRecordDefaults(3, 1)).toEqual({});
  });

  it("un campo vacio no borra el anterior", async () => {
    const base = { unidadId: 4, capturedAt: new Date().toISOString() };
    await saveRecordDefaults(2, 1, { ...base, origen: "A", destino: "B" });
    await saveRecordDefaults(2, 1, { ...base, origen: "", destino: "C" });

    expect(await loadRecordDefaults(2, 1)).toMatchObject({
      origen: "A",
      destino: "C",
    });
  });

  it("toma el punto de control del propio usuario", async () => {
    sdk.getAssociationMembers.mockResolvedValue({
      status: 200,
      data: [
        { id: 9, punto_control: "Otro" },
        { id: 2, punto_control: "Terminal Central" },
      ],
    });
    expect(await getControlPoint("tok", 1, "2")).toBe("Terminal Central");

    sdk.getAssociationMembers.mockResolvedValue({ status: 0, data: null });
    expect(await getControlPoint("tok", 1, 2)).toBe("");
  });
});
