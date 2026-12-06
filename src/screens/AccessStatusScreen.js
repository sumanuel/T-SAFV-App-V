import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { USER_STATUSES } from "../constants/accessControl";
import { useTheme } from "../context/ThemeContext";
import { borderRadius, rf, spacing } from "../utils/responsive";
import { logger } from "../utils/logger";
import { confirmSignOut } from "../utils/confirmSignOut";

const statusContent = {
  missing: {
    title: "Perfil no disponible",
    description:
      "La cuenta existe en autenticación, pero no tiene un perfil operativo dentro de una asociación.",
    label: "Requiere revisión",
  },
  [USER_STATUSES.PENDING_APPROVAL]: {
    title: "Cuenta en revisión",
    description:
      "Tu acceso ya fue creado, pero aún falta la aprobación interna de la asociación para habilitar la operación.",
    label: "Pendiente",
  },
  [USER_STATUSES.SUSPENDED]: {
    title: "Cuenta suspendida",
    description:
      "El acceso fue suspendido temporalmente. Contacta al administrador para revisar el estado.",
    label: "Suspendida",
  },
  [USER_STATUSES.DISABLED]: {
    title: "Cuenta deshabilitada",
    description:
      "El acceso fue deshabilitado y no puede operar dentro de la aplicación.",
    label: "Bloqueada",
  },
};

const roleLabels = {
  administrator: "Administrador",
  fiscal: "Fiscal",
  owner: "Propietario",
};

export default function AccessStatusScreen({
  authUser,
  onAcceptInvitation,
  onSignOut,
  pendingInvitation,
  userProfile,
}) {
  const { colors, isDarkMode } = useTheme();
  const currentStatus = userProfile?.status || "missing";
  const content = statusContent[currentStatus] || statusContent.missing;
  const [acceptingInvitation, setAcceptingInvitation] = useState(false);
  const [invitationForm, setInvitationForm] = useState({
    fullName: authUser?.nombre
      ? (authUser.nombre + " " + (authUser.apellido || "")).trim()
      : "",
    phone: "",
    invitationCode:
      pendingInvitation?.id || pendingInvitation?.invitationCode || "",
  });

  useEffect(() => {
    setInvitationForm({
      fullName: authUser?.nombre
        ? (authUser.nombre + " " + (authUser.apellido || "")).trim()
        : "",
      phone: "",
      invitationCode:
        pendingInvitation?.id || pendingInvitation?.invitationCode || "",
    });
  }, [
    authUser?.nombre,
    authUser?.apellido,
    pendingInvitation?.id,
    pendingInvitation?.invitationCode,
  ]);

  const handleAcceptInvitation = async () => {
    if (!pendingInvitation || !onAcceptInvitation) {
      return;
    }

    if (!invitationForm.fullName.trim()) {
      return;
    }

    setAcceptingInvitation(true);

    try {
      await onAcceptInvitation(invitationForm);
    } catch (error) {
      logger.error("Error accepting pending invitation:", error);
    } finally {
      setAcceptingInvitation(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <LinearGradient
          colors={
            isDarkMode
              ? ["#18314b", "#0c1724", "#09111a"]
              : ["#dce8f7", "#f2f6fb", "#eef2f6"]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.card, { borderColor: colors.borderStrong }]}
        >
          <Text style={[styles.kicker, { color: colors.primary }]}>
            Estado de acceso
          </Text>
          <Text style={[styles.title, { color: colors.text }]}>
            {content.title}
          </Text>
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            {content.description}
          </Text>

          <View
            style={[
              styles.statusBox,
              {
                backgroundColor: colors.cardBackground,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.statusLabel, { color: colors.textTertiary }]}>
              Usuario
            </Text>
            <Text style={[styles.statusValue, { color: colors.text }]}>
              {userProfile?.fullName || "Sin perfil asignado"}
            </Text>
            <Text style={[styles.statusMeta, { color: colors.primary }]}>
              {content.label}
            </Text>
          </View>

          {currentStatus === "missing" && pendingInvitation ? (
            <View
              style={[
                styles.invitationCard,
                {
                  backgroundColor: colors.cardBackground,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text
                style={[styles.invitationKicker, { color: colors.primary }]}
              >
                Invitación detectada
              </Text>
              <Text style={[styles.invitationTitle, { color: colors.text }]}>
                Ya puedes unirte a la asociación
              </Text>
              <Text
                style={[
                  styles.invitationDescription,
                  { color: colors.textSecondary },
                ]}
              >
                Encontramos una invitación pendiente para {authUser?.email} en
                la asociación{" "}
                {pendingInvitation.asociacion_nombre || "asignada"}. Al
                aceptarla se activará tu perfil con el rol indicado.
              </Text>

              <View style={styles.statusBox}>
                <Text
                  style={[styles.statusLabel, { color: colors.textTertiary }]}
                >
                  Asociación
                </Text>
                <Text style={[styles.statusValue, { color: colors.text }]}>
                  {pendingInvitation.asociacion_nombre || "Sin asociación"}
                </Text>
                <Text style={[styles.statusMeta, { color: colors.primary }]}>
                  RIF {pendingInvitation.asociacion_rif || "Sin RIF"}
                </Text>
              </View>

              <View style={styles.statusBox}>
                <Text
                  style={[styles.statusLabel, { color: colors.textTertiary }]}
                >
                  Rol asignado
                </Text>
                <Text style={[styles.statusValue, { color: colors.text }]}>
                  {roleLabels[
                    String(pendingInvitation.rol_invitado || "").toLowerCase()
                  ] || pendingInvitation.rol_invitado}
                </Text>
                <Text style={[styles.statusMeta, { color: colors.primary }]}>
                  Código{" "}
                  {pendingInvitation.id || pendingInvitation.invitationCode}
                </Text>
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>
                  Nombre completo
                </Text>
                <TextInput
                  onChangeText={(value) =>
                    setInvitationForm((current) => ({
                      ...current,
                      fullName: value,
                    }))
                  }
                  placeholder="Nombre del colaborador"
                  placeholderTextColor={colors.textTertiary}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBackground,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  value={invitationForm.fullName}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>
                  Teléfono
                </Text>
                <TextInput
                  keyboardType="phone-pad"
                  onChangeText={(value) =>
                    setInvitationForm((current) => ({
                      ...current,
                      phone: value,
                    }))
                  }
                  placeholder="0412-0000000"
                  placeholderTextColor={colors.textTertiary}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBackground,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  value={invitationForm.phone}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>
                  Código visible
                </Text>
                <TextInput
                  autoCapitalize="characters"
                  onChangeText={(value) =>
                    setInvitationForm((current) => ({
                      ...current,
                      invitationCode: value,
                    }))
                  }
                  placeholder="INV-000001"
                  placeholderTextColor={colors.textTertiary}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBackground,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  value={invitationForm.invitationCode}
                />
              </View>

              <Pressable
                onPress={handleAcceptInvitation}
                style={[styles.button, { backgroundColor: colors.primary }]}
              >
                {acceptingInvitation ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={[styles.buttonText, { color: colors.white }]}>
                    Aceptar invitación
                  </Text>
                )}
              </Pressable>
            </View>
          ) : null}

          <Pressable
            onPress={() => confirmSignOut(onSignOut)}
            style={[styles.button, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.buttonText, { color: colors.white }]}>
              Cerrar sesión
            </Text>
          </Pressable>
        </LinearGradient>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: spacing.lg,
  },
  card: {
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  kicker: {
    fontSize: rf(12),
    fontWeight: "800",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  title: {
    fontSize: rf(30),
    fontWeight: "900",
    letterSpacing: -0.8,
  },
  description: {
    fontSize: rf(14),
    lineHeight: rf(21),
  },
  statusBox: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  statusLabel: {
    fontSize: rf(11),
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  statusValue: {
    fontSize: rf(18),
    fontWeight: "800",
  },
  statusMeta: {
    fontSize: rf(12),
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  invitationCard: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  invitationKicker: {
    fontSize: rf(11),
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  invitationTitle: {
    fontSize: rf(20),
    fontWeight: "800",
  },
  invitationDescription: {
    fontSize: rf(13),
    lineHeight: rf(20),
  },
  formGroup: {
    gap: spacing.xs,
  },
  fieldLabel: {
    fontSize: rf(12),
    fontWeight: "700",
  },
  input: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: rf(14),
  },
  button: {
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: "center",
  },
  buttonText: {
    fontSize: rf(14),
    fontWeight: "800",
  },
});
