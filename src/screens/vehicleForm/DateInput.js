import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";
import { borderRadius, rf, spacing } from "../../utils/responsive";
import { formatDisplayDate, formatInputDate } from "../../utils/traza";

// Fecha elegida en un calendario. `value` es "AAAA-MM-DD" (lo que espera la API)
// y se muestra como "DD/MM/AAAA".
export default function DateInput({ value, placeholder, canClear, onChange }) {
  const { colors } = useTheme();
  const [picking, setPicking] = useState(false);
  const label = formatDisplayDate(value);

  const handlePicked = (event, selectedDate) => {
    setPicking(false);
    // En Android, cancelar tambien dispara el evento con una fecha.
    if (event?.type === "dismissed" || !selectedDate) return;
    onChange(formatInputDate(selectedDate));
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Elegir fecha"
        onPress={() => setPicking(true)}
        style={[
          styles.selector,
          {
            backgroundColor: colors.inputBackground,
            borderColor: colors.border,
          },
        ]}
      >
        <Text
          style={[
            styles.value,
            { color: label ? colors.text : colors.textTertiary },
          ]}
        >
          {label || placeholder}
        </Text>
        <Ionicons
          name="calendar-outline"
          size={rf(18)}
          color={colors.textSecondary}
        />
      </Pressable>

      {canClear && label ? (
        <Pressable accessibilityRole="button" onPress={() => onChange("")}>
          <Text style={[styles.clear, { color: colors.primary }]}>
            Quitar fecha
          </Text>
        </Pressable>
      ) : null}

      {picking ? (
        <DateTimePicker
          value={label ? new Date(`${value}T00:00:00`) : new Date()}
          mode="date"
          onChange={handlePicked}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  selector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    minHeight: rf(44),
  },
  value: { fontSize: rf(14) },
  clear: { fontSize: rf(12), fontWeight: "700" },
});
