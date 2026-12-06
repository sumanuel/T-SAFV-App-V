import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";
import { stepPassengers } from "../../utils/fiscalRecord";
import { borderRadius, rf, spacing } from "../../utils/responsive";

// Numero de pasajeros con botones grandes, para usar de pie y con una mano.
export default function PassengerStepper({ value, onChange }) {
  const { colors } = useTheme();

  const button = (icon, delta, label) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => onChange(stepPassengers(value, delta))}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colors.primaryStrong, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Ionicons name={icon} size={rf(32)} color={colors.white} />
    </Pressable>
  );

  return (
    <View style={styles.row}>
      {button("remove", -1, "Quitar un pasajero")}
      <TextInput
        accessibilityLabel="Pasajeros"
        value={value}
        onChangeText={(text) => onChange(text.replace(/[^0-9]/g, ""))}
        placeholder="0"
        placeholderTextColor={colors.textTertiary}
        keyboardType="number-pad"
        maxLength={3}
        selectTextOnFocus
        style={[
          styles.input,
          {
            backgroundColor: colors.inputBackground,
            borderColor: colors.borderStrong,
            color: colors.text,
          },
        ]}
      />
      {button("add", 1, "Agregar un pasajero")}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "stretch", gap: spacing.md },
  button: {
    width: rf(72),
    minHeight: rf(68),
    borderRadius: borderRadius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    flex: 1,
    borderWidth: 2,
    borderRadius: borderRadius.lg,
    textAlign: "center",
    fontSize: rf(34),
    fontWeight: "900",
    paddingVertical: 0,
  },
});
