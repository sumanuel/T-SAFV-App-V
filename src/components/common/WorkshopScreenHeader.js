import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../context/ThemeContext";
import { borderRadius, rf, spacing } from "../../utils/responsive";

function getHeaderTone(section, isDarkMode) {
  const normalizedSection = (section || "").toLowerCase();

  if (normalizedSection.includes("recep")) {
    return {
      colors: isDarkMode
        ? ["#8a5d18", "#57380d", "#171109"]
        : ["#d99b32", "#9a5c17", "#5f3409"],
      icon: "people-outline",
    };
  }

  if (
    normalizedSection.includes("cost") ||
    normalizedSection.includes("repuesto")
  ) {
    return {
      colors: isDarkMode
        ? ["#8f5610", "#5d3607", "#171109"]
        : ["#d9821f", "#9d5710", "#623109"],
      icon: "construct-outline",
    };
  }

  if (
    normalizedSection.includes("equipo") ||
    normalizedSection.includes("control") ||
    normalizedSection.includes("soporte")
  ) {
    return {
      colors: isDarkMode
        ? ["#415067", "#253041", "#0c1117"]
        : ["#5a738f", "#31455f", "#172333"],
      icon: "shield-checkmark-outline",
    };
  }

  return {
    colors: isDarkMode
      ? ["#1350a7", "#0d3570", "#09111a"]
      : ["#1e7af1", "#0f5fd2", "#0d3f8a"],
    icon: "speedometer-outline",
  };
}

export default function WorkshopScreenHeader({
  title,
  subtitle,
  section,
  onBack,
  rightAction,
  badgeIcon,
  badgeImageSource,
  compact = false,
}) {
  const { isDarkMode } = useTheme();
  const insets = useSafeAreaInsets();
  const headerTone = getHeaderTone(section, isDarkMode);

  // Cabecera baja (volver + titulo) para pantallas de trabajo. Se usa dentro de
  // un SafeAreaView, que ya deja el margen superior.
  if (compact) {
    return (
      <LinearGradient
        colors={headerTone.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.compactSurface}
      >
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            onPress={onBack}
            style={styles.heroIconButton}
          >
            <Ionicons color="#ffffff" name="arrow-back" size={rf(20)} />
          </Pressable>
        ) : null}
        <View style={styles.titleWrap}>
          <Text style={styles.compactTitle}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </LinearGradient>
    );
  }

  return (
    <View style={styles.wrapper}>
      <LinearGradient
        colors={headerTone.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.heroSurface,
          { paddingTop: Math.max(insets.top, spacing.sm) },
        ]}
      >
        {onBack || rightAction ? (
          <View style={styles.topRow}>
            {onBack ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Volver"
                onPress={onBack}
                style={styles.heroIconButton}
              >
                <Ionicons color="#ffffff" name="arrow-back" size={rf(20)} />
              </Pressable>
            ) : (
              <View style={styles.iconButtonSpacer} />
            )}

            {rightAction ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  rightAction.badgeCount > 0
                    ? `${rightAction.label || "Acción"}, ${rightAction.badgeCount} sin leer`
                    : rightAction.label || "Acción"
                }
                onPress={rightAction.onPress}
                style={styles.heroIconButton}
              >
                <Ionicons
                  color={rightAction.color || "#ffffff"}
                  name={rightAction.icon || "ellipsis-horizontal"}
                  size={rf(20)}
                />
                {rightAction.badgeCount > 0 ? (
                  <View
                    style={[
                      styles.badge,
                      { borderColor: headerTone.colors[0] },
                    ]}
                  >
                    <Text style={styles.badgeText}>
                      {rightAction.badgeCount > 9
                        ? "9+"
                        : rightAction.badgeCount}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            ) : (
              <View style={styles.iconButtonSpacer} />
            )}
          </View>
        ) : null}

        <View style={styles.heroRow}>
          <View style={styles.heroBadge}>
            {badgeImageSource ? (
              <Image
                source={badgeImageSource}
                resizeMode="contain"
                style={styles.badgeImage}
              />
            ) : (
              <Ionicons
                color="#D6E7FF"
                name={badgeIcon || headerTone.icon}
                size={rf(40)}
              />
            )}
          </View>

          <View style={styles.titleWrap}>
            {section ? <Text style={styles.section}>{section}</Text> : null}
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  compactSurface: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  compactTitle: { fontSize: rf(18), fontWeight: "800", color: "#ffffff" },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  heroSurface: {
    borderRadius: borderRadius.xl,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  heroRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  heroBadge: {
    width: rf(92),
    height: rf(92),
    borderRadius: borderRadius.xl,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  badgeImage: {
    width: "90%",
    height: "90%",
    borderRadius: borderRadius.md,
  },
  titleWrap: { flex: 1, gap: spacing.xs / 2 },
  section: {
    fontSize: rf(11),
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    color: "rgba(255,255,255,0.74)",
  },
  title: {
    fontSize: rf(23),
    fontWeight: "800",
    letterSpacing: -0.4,
    color: "#ffffff",
  },
  subtitle: {
    fontSize: rf(12),
    lineHeight: rf(17),
    color: "rgba(255,255,255,0.84)",
  },
  heroIconButton: {
    position: "relative",
    width: rf(36),
    height: rf(36),
    borderRadius: borderRadius.pill,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  iconButtonSpacer: { width: rf(36), height: rf(36) },
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: rf(18),
    height: rf(18),
    borderRadius: rf(9),
    borderWidth: 2,
    backgroundColor: "#e6473f",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: {
    color: "#ffffff",
    fontSize: rf(10),
    fontWeight: "800",
  },
});
