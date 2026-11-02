import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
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
import { listVehiclesWithCache } from "../services/vehicles/vehicleService";
import { borderRadius, rf, spacing } from "../utils/responsive";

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
  const photosRef = useRef(photos);
  const handedOffRef = useRef(false);
  const scrollRef = useRef(null);
  const choferRef = useRef(null);
  const origenRef = useRef(null);
  const destinoRef = useRef(null);
  const pasajerosRef = useRef(null);

  const focusField = (ref, y) => {
    scrollRef.current?.scrollTo({
      y: Math.max(y - spacing.lg, 0),
      animated: true,
    });
    ref?.current?.focus?.();
  };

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

  const selectedUnit = useMemo(
    () =>
      units.find((unit) => String(unit.id) === String(selectedUnitId)) || null,
    [selectedUnitId, units],
  );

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

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <WorkshopScreenHeader
            onBack={onBack}
            section="Fiscalización"
            badgeIcon="clipboard-outline"
            title="Registrar fiscalización"
            subtitle={activeAssociation?.nombre || "Sin asociación activa"}
          />

          {unitsFromCache ? (
            <Text style={[styles.offlineNotice, { color: colors.warning }]}>
              Sin conexión: se muestran las unidades guardadas la última vez.
            </Text>
          ) : null}

          <View
            style={[
              styles.formCard,
              {
                backgroundColor: colors.cardBackground,
                borderColor: colors.border,
              },
            ]}
          >
            <Text
              style={[styles.sectionLabel, { color: colors.textSecondary }]}
            >
              Unidad
            </Text>
            {loading ? (
              <ActivityIndicator color={colors.primary} size="small" />
            ) : initialUnit ? null : units.length ? (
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
                            ? colors.primary
                            : colors.cardMuted,
                          borderColor: selected
                            ? colors.primary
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
            ) : (
              <Text style={[styles.helpText, { color: colors.textSecondary }]}>
                No hay unidades activas para fiscalizar.
              </Text>
            )}

            {selectedUnit ? (
              <View
                style={[
                  styles.unitSummary,
                  {
                    backgroundColor: colors.cardMuted,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.unitSummaryTitle, { color: colors.text }]}>
                  {getUnitLabel(selectedUnit)}
                </Text>
                <Text
                  style={[styles.unitSummaryAccent, { color: colors.accent }]}
                >
                  Placa: {selectedUnit.placa || "Sin placa"}
                </Text>
                <Text
                  style={[styles.unitSummaryCode, { color: colors.primary }]}
                >
                  Unidad N° {selectedUnit.numero_unidad || selectedUnit.id}
                </Text>
                <Text
                  style={[
                    styles.unitSummaryMeta,
                    { color: colors.textSecondary },
                  ]}
                >
                  Propietario:{" "}
                  {[
                    selectedUnit.propietario_nombre,
                    selectedUnit.propietario_apellido,
                  ]
                    .filter(Boolean)
                    .join(" ") || "Sin propietario"}
                </Text>
                <Text
                  style={[
                    styles.unitSummaryMeta,
                    { color: colors.textSecondary },
                  ]}
                >
                  Chofer actual:{" "}
                  {selectedUnit.ultimo_chofer ||
                    selectedUnit.chofer ||
                    "Sin chofer"}
                </Text>
              </View>
            ) : null}
          </View>

          <View
            style={[
              styles.formCard,
              {
                backgroundColor: colors.cardBackground,
                borderColor: colors.border,
              },
            ]}
          >
            <Text
              style={[styles.sectionLabel, { color: colors.textSecondary }]}
            >
              Datos de fiscalización
            </Text>
            <Field
              colors={colors}
              label="Chofer"
              value={chofer}
              onChangeText={setChofer}
              placeholder="Nombre del chofer"
              autoCapitalize="words"
              inputRef={choferRef}
              returnKeyType="next"
              onFocus={() =>
                scrollRef.current?.scrollTo({ y: 420, animated: true })
              }
              onSubmitEditing={() => focusField(origenRef, 500)}
            />
            <Field
              colors={colors}
              label="Origen"
              value={origen}
              onChangeText={setOrigen}
              placeholder="Punto de salida"
              autoCapitalize="sentences"
              inputRef={origenRef}
              returnKeyType="next"
              onFocus={() =>
                scrollRef.current?.scrollTo({ y: 500, animated: true })
              }
              onSubmitEditing={() => focusField(destinoRef, 580)}
            />
            <Field
              colors={colors}
              label="Destino"
              value={destino}
              onChangeText={setDestino}
              placeholder="Punto de destino"
              autoCapitalize="sentences"
              inputRef={destinoRef}
              returnKeyType="next"
              onFocus={() =>
                scrollRef.current?.scrollTo({ y: 580, animated: true })
              }
              onSubmitEditing={() => focusField(pasajerosRef, 660)}
            />
            <Field
              colors={colors}
              label="Pasajeros"
              value={pasajeros}
              onChangeText={(value) =>
                setPasajeros(value.replace(/[^0-9]/g, ""))
              }
              placeholder="0"
              keyboardType="numeric"
              inputRef={pasajerosRef}
              returnKeyType="done"
              onFocus={() =>
                scrollRef.current?.scrollTo({ y: 660, animated: true })
              }
            />
          </View>

          <View
            style={[
              styles.formCard,
              {
                backgroundColor: colors.cardBackground,
                borderColor: colors.border,
              },
            ]}
          >
            <PhotoAttachment
              photos={photos}
              onChange={setPhotos}
              max={1}
              label="Foto de los pasajeros"
              hint="Toma o elige una foto. Se reduce de tamaño antes de enviarse."
              disabled={submitting}
            />
          </View>

          <Pressable
            onPress={handleSubmit}
            disabled={submitting || !selectedUnitId}
            style={[
              styles.submitBtn,
              { backgroundColor: submitting ? colors.border : colors.accent },
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={colors.white} size="small" />
            ) : (
              <>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={rf(18)}
                  color={colors.white}
                />
                <Text style={[styles.submitText, { color: colors.white }]}>
                  Guardar fiscalización
                </Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
    paddingBottom: spacing.xxl * 2,
  },
  formCard: {
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionLabel: {
    fontSize: rf(11),
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  unitChipWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  unitChip: {
    borderWidth: 1,
    borderRadius: borderRadius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  unitChipText: { fontSize: rf(12), fontWeight: "800" },
  unitSummary: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: spacing.xs,
  },
  unitSummaryTitle: { fontSize: rf(16), fontWeight: "800" },
  unitSummaryAccent: { fontSize: rf(16), fontWeight: "900" },
  unitSummaryCode: { fontSize: rf(14), fontWeight: "800" },
  unitSummaryMeta: { fontSize: rf(12), lineHeight: rf(18) },
  helpText: { fontSize: rf(13), lineHeight: rf(19) },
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
    fontSize: rf(14),
    minHeight: rf(44),
  },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: borderRadius.xl,
    minHeight: rf(52),
    paddingHorizontal: spacing.lg,
  },
  submitText: { fontSize: rf(15), fontWeight: "800" },
});
