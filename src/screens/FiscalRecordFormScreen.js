import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PhotoAttachment from "../components/common/PhotoAttachment";
import WorkshopScreenHeader from "../components/common/WorkshopScreenHeader";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { deletePhoto } from "../services/media/photoFiles";
import { KINDS, newRequestId } from "../services/offline/outbox";
import { submitRecord } from "../services/offline/submitRecord";
import {
  getControlPoint,
  loadRecordDefaults,
  saveRecordDefaults,
} from "../services/fiscales/recordDefaults";
import { listVehiclesWithCache } from "../services/vehicles/vehicleService";
import {
  exceededSeats,
  recentPassMessage,
  recentPassMinutes,
} from "../utils/fiscalRecord";
import { borderRadius, rf, spacing } from "../utils/responsive";
import PassengerStepper from "./fiscalRecord/PassengerStepper";

function getUnitLabel(unit) {
  return (
    [unit?.marca, unit?.modelo, unit?.ano].filter(Boolean).join(" ") ||
    "Unidad sin descripción"
  );
}

export default function FiscalRecordFormScreen({
  initialUnit,
  onBack,
  onSaved,
}) {
  const { colors } = useTheme();
  const { token, activeAssociation, authUser } = useAuth();
  const asociacionId = activeAssociation?.id;
  const [units, setUnits] = useState([]);
  const [unitsFromCache, setUnitsFromCache] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedUnitId, setSelectedUnitId] = useState(initialUnit?.id || null);
  const [chofer, setChofer] = useState(
    initialUnit?.ultimo_chofer || initialUnit?.chofer || "",
  );
  const [origen, setOrigen] = useState("");
  const [destino, setDestino] = useState("");
  const [pasajeros, setPasajeros] = useState("");
  const [photos, setPhotos] = useState([]);
  const [passes, setPasses] = useState({});
  const [openedAt] = useState(() => Date.now());
  const photosRef = useRef(photos);
  const handedOffRef = useRef(false);
  const destinoRef = useRef(null);
  const choferRef = useRef(null);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  // Si el usuario sale sin guardar, la foto preparada no debe quedar huerfana.
  useEffect(
    () => () => {
      if (!handedOffRef.current) {
        photosRef.current.forEach((photo) => deletePhoto(photo.path));
      }
    },
    [],
  );

  useEffect(() => {
    if (!asociacionId) {
      setUnits([]);
      setLoading(false);
      return;
    }

    const load = async () => {
      setLoading(true);
      try {
        const {
          units: data,
          fromCache,
          failed,
        } = await listVehiclesWithCache(token, asociacionId);
        setUnits(data);
        setUnitsFromCache(fromCache);
        setSelectedUnitId(
          (current) => current || initialUnit?.id || data[0]?.id || null,
        );
        if (failed && !initialUnit) {
          Alert.alert(
            "Fiscalización",
            "No se pudieron cargar las unidades activas.",
          );
        }
      } catch {
        Alert.alert(
          "Fiscalización",
          "No se pudieron cargar las unidades activas.",
        );
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [asociacionId, initialUnit?.id, token]);

  // Propone lo ultimo usado en este telefono; la primera vez, el origen es el
  // punto de control del fiscal. Nunca pisa lo que ya se haya escrito.
  useEffect(() => {
    if (!asociacionId) return undefined;
    let cancelled = false;

    const prefill = async () => {
      const saved = await loadRecordDefaults(authUser?.id, asociacionId);
      if (cancelled) return;
      setPasses(saved.passes || {});
      if (saved.destino) setDestino((current) => current || saved.destino);
      const start =
        saved.origen ||
        (await getControlPoint(token, asociacionId, authUser?.id));
      if (!cancelled && start) setOrigen((current) => current || start);
    };

    prefill();
    return () => {
      cancelled = true;
    };
  }, [asociacionId, authUser?.id, token]);

  // La unidad elegida desde Inicio se muestra sin esperar a que cargue la lista.
  const selectedUnit = useMemo(
    () =>
      units.find((unit) => String(unit.id) === String(selectedUnitId)) ||
      (String(initialUnit?.id) === String(selectedUnitId) ? initialUnit : null),
    [initialUnit, selectedUnitId, units],
  );

  const recentMinutes = recentPassMinutes(selectedUnit, passes, openedAt);
  const seatsExceeded = exceededSeats(pasajeros, selectedUnit);

  const handleSubmit = async () => {
    if (!asociacionId || !selectedUnitId) {
      Alert.alert(
        "Datos incompletos",
        "Selecciona una unidad para registrar la fiscalización.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        unidad_id: Number(selectedUnitId),
        asociacion_id: Number(asociacionId),
        chofer: chofer.trim(),
        origen: origen.trim(),
        destino: destino.trim(),
        pasajeros: pasajeros ? Number(pasajeros) : undefined,
      };
      // El id y la hora se fijan ahora: si hay que reenviar el registro, la API
      // no lo duplica y conserva la hora real de la fiscalización.
      const requestId = newRequestId();
      const capturedAt = new Date().toISOString();

      // La foto pasa a ser responsabilidad del envio (o de la bandeja de salida).
      handedOffRef.current = true;
      const result = await submitRecord({
        kind: KINDS.FISCALIZACION,
        token,
        userId: authUser?.id,
        id: requestId,
        payload,
        capturedAt,
        photos,
        fallbackMessage: "No se pudo guardar la fiscalización.",
      });

      if (result.outcome !== "rejected") {
        await saveRecordDefaults(authUser?.id, asociacionId, {
          origen: payload.origen,
          destino: payload.destino,
          unidadId: payload.unidad_id,
          capturedAt,
        });
      }

      if (result.outcome === "rejected") {
        handedOffRef.current = false;
        Alert.alert("Error", result.message);
      } else if (result.outcome === "sent") {
        Alert.alert(
          "Fiscalización registrada",
          result.photosRejected > 0
            ? "La fiscalización fue guardada, pero el servidor no aceptó la foto."
            : "La traza operativa fue guardada correctamente.",
        );
        onSaved?.();
      } else {
        Alert.alert(
          "Guardada en el teléfono",
          result.outcome === "photo_queued"
            ? "La fiscalización se envió, pero la foto quedó guardada y se subirá automáticamente cuando haya conexión."
            : "No se pudo enviar ahora. La fiscalización quedó guardada y se enviará automáticamente cuando haya conexión.",
        );
        onSaved?.();
      }
    } catch (error) {
      handedOffRef.current = false;
      Alert.alert(
        "Error",
        error?.message || "No se pudo guardar la fiscalización.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const card = [
    styles.formCard,
    { backgroundColor: colors.cardBackground, borderColor: colors.border },
  ];

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <WorkshopScreenHeader
            compact
            onBack={onBack}
            section="Fiscalización"
            title="Registrar fiscalización"
            subtitle={activeAssociation?.nombre || "Sin asociación activa"}
          />

          {unitsFromCache ? (
            <Text style={[styles.offlineNotice, { color: colors.warning }]}>
              Sin conexión: se muestran las unidades guardadas la última vez.
            </Text>
          ) : null}

          <View style={card}>
            {!initialUnit && units.length ? (
              <View style={styles.unitChipWrap}>
                {units.map((unit) => {
                  const selected = String(unit.id) === String(selectedUnitId);
                  return (
                    <Pressable
                      key={unit.id}
                      onPress={() => {
                        setSelectedUnitId(unit.id);
                        setChofer(unit.ultimo_chofer || unit.chofer || "");
                      }}
                      style={[
                        styles.unitChip,
                        {
                          backgroundColor: selected
                            ? colors.primaryStrong
                            : colors.cardMuted,
                          borderColor: selected
                            ? colors.primaryStrong
                            : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.unitChipText,
                          { color: selected ? colors.white : colors.text },
                        ]}
                      >
                        U-{unit.numero_unidad || unit.id}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            {selectedUnit ? (
              <View style={styles.unitSummary}>
                <View style={styles.unitSummaryRow}>
                  <Text style={[styles.unitNumber, { color: colors.primary }]}>
                    U-{selectedUnit.numero_unidad || selectedUnit.id}
                  </Text>
                  <Text style={[styles.unitPlate, { color: colors.text }]}>
                    {selectedUnit.placa || "Sin placa"}
                  </Text>
                </View>
                <Text
                  style={[styles.helpText, { color: colors.textSecondary }]}
                >
                  {[
                    getUnitLabel(selectedUnit),
                    selectedUnit.numero_puestos
                      ? `${selectedUnit.numero_puestos} puestos`
                      : null,
                    [
                      selectedUnit.propietario_nombre,
                      selectedUnit.propietario_apellido,
                    ]
                      .filter(Boolean)
                      .join(" "),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              </View>
            ) : loading ? (
              <ActivityIndicator color={colors.primary} size="small" />
            ) : (
              <Text style={[styles.helpText, { color: colors.textSecondary }]}>
                No hay unidades activas para fiscalizar.
              </Text>
            )}

            {recentMinutes !== null ? (
              <Warning
                colors={colors}
                message={recentPassMessage(recentMinutes)}
              />
            ) : null}
          </View>

          <View style={card}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Pasajeros
            </Text>
            <PassengerStepper value={pasajeros} onChange={setPasajeros} />
            {seatsExceeded ? (
              <Warning
                colors={colors}
                message={`Supera los ${seatsExceeded} puestos de la unidad. Puedes guardar igual.`}
              />
            ) : null}
          </View>

          <View style={card}>
            <Field
              colors={colors}
              label="Origen"
              value={origen}
              onChangeText={setOrigen}
              placeholder="Punto de salida"
              autoCapitalize="sentences"
              selectTextOnFocus
              returnKeyType="next"
              onSubmitEditing={() => destinoRef.current?.focus()}
            />
            <Field
              colors={colors}
              label="Destino"
              value={destino}
              onChangeText={setDestino}
              placeholder="Punto de destino"
              autoCapitalize="sentences"
              selectTextOnFocus
              inputRef={destinoRef}
              returnKeyType="next"
              onSubmitEditing={() => choferRef.current?.focus()}
            />
            <Field
              colors={colors}
              label="Chofer"
              value={chofer}
              onChangeText={setChofer}
              placeholder="Nombre del chofer"
              autoCapitalize="words"
              selectTextOnFocus
              inputRef={choferRef}
              returnKeyType="done"
            />
          </View>

          <View style={card}>
            <PhotoAttachment
              photos={photos}
              onChange={setPhotos}
              max={1}
              label="Foto de los pasajeros"
              hint="Toma o elige una foto. Se reduce de tamaño antes de enviarse."
              disabled={submitting}
            />
          </View>
        </ScrollView>

        {/* Fuera del scroll: Guardar queda siempre a la vista. */}
        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            onPress={handleSubmit}
            disabled={submitting || !selectedUnitId}
            style={[
              styles.submitBtn,
              {
                backgroundColor: colors.primaryStrong,
                opacity: submitting || !selectedUnitId ? 0.6 : 1,
              },
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={colors.white} size="small" />
            ) : (
              <>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={rf(24)}
                  color={colors.white}
                />
                <Text style={[styles.submitText, { color: colors.white }]}>
                  Guardar fiscalización
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Warning({ colors, message }) {
  return (
    <View
      accessibilityRole="alert"
      style={[styles.warning, { borderColor: colors.warning }]}
    >
      <Ionicons name="warning" size={rf(20)} color={colors.warning} />
      <Text style={[styles.warningText, { color: colors.text }]}>
        {message}
      </Text>
    </View>
  );
}

function Field({ colors, label, inputRef, ...props }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <TextInput
        ref={inputRef}
        placeholderTextColor={colors.textTertiary}
        style={[
          styles.input,
          {
            backgroundColor: colors.inputBackground,
            borderColor: colors.border,
            color: colors.text,
          },
        ]}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  offlineNotice: { fontSize: rf(12), fontWeight: "600" },
  safe: { flex: 1 },
  container: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  formCard: {
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    padding: spacing.md,
    gap: spacing.md,
  },
  unitChipWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  unitChip: {
    borderWidth: 1,
    borderRadius: borderRadius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  unitChipText: { fontSize: rf(14), fontWeight: "800" },
  unitSummary: { gap: spacing.xs },
  unitSummaryRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  unitNumber: { fontSize: rf(30), fontWeight: "900" },
  unitPlate: { fontSize: rf(22), fontWeight: "800" },
  helpText: { fontSize: rf(13), lineHeight: rf(19) },
  warning: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 2,
    borderRadius: borderRadius.md,
    padding: spacing.md,
  },
  warningText: {
    flex: 1,
    fontSize: rf(13),
    fontWeight: "700",
    lineHeight: rf(19),
  },
  fieldWrap: { gap: spacing.xs },
  label: {
    fontSize: rf(12),
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: rf(17),
    minHeight: rf(52),
  },
  footer: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: borderRadius.xl,
    minHeight: rf(62),
    paddingHorizontal: spacing.lg,
  },
  submitText: { fontSize: rf(18), fontWeight: "900" },
});
