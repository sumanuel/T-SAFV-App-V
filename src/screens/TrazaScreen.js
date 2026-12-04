import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PhotoViewerModal from "../components/common/PhotoViewerModal";
import WorkshopScreenHeader from "../components/common/WorkshopScreenHeader";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useTraza } from "../hooks/useTraza";
import { useTrazaPhotos } from "../hooks/useTrazaPhotos";
import sdk from "../services/api/sdk";
import { borderRadius, rf, spacing } from "../utils/responsive";
import {
  buildTrazaCsv,
  extractFiscalOptions,
  filterTraza,
  formatDisplayDate,
  formatInputDate,
  sumPassengers,
} from "../utils/traza";
import TrazaFilters from "./traza/TrazaFilters";
import TrazaRow from "./traza/TrazaRow";

export default function TrazaScreen({ initialUnit, onBack, currentRole }) {
  const { colors } = useTheme();
  const { token, activeAssociation } = useAuth();
  const today = formatInputDate(new Date());
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [selectedFiscalId, setSelectedFiscalId] = useState("ALL");
  const [selectedUnitId, setSelectedUnitId] = useState(initialUnit?.id || null);
  const [viewerPhotoId, setViewerPhotoId] = useState(null);

  const asociacionId = activeAssociation?.id;
  const { items, loading, refresh } = useTraza({
    token,
    associationId: asociacionId,
    isOwner: currentRole === "owner",
    unitId: selectedUnitId,
    startDate,
    endDate,
  });

  const photoMap = useTrazaPhotos({ token, items });

  useEffect(() => {
    setSelectedUnitId(initialUnit?.id || null);
    if (initialUnit?.placa || initialUnit?.numero_unidad) {
      setSearchQuery(initialUnit?.placa || initialUnit?.numero_unidad || "");
    } else {
      setSearchQuery("");
    }
  }, [initialUnit?.id, initialUnit?.numero_unidad, initialUnit?.placa]);

  const fiscalOptions = useMemo(() => extractFiscalOptions(items), [items]);
  const filtered = useMemo(
    () =>
      filterTraza(items, {
        fiscalId: selectedFiscalId,
        unitId: selectedUnitId,
        query: searchQuery,
      }),
    [items, searchQuery, selectedFiscalId, selectedUnitId],
  );
  const totalPasajeros = useMemo(() => sumPassengers(filtered), [filtered]);

  const exportTraza = async () => {
    if (!filtered.length) return;
    await Share.share({
      title: "Exportación de trazas",
      message: buildTrazaCsv(filtered),
    });
  };

  if (!asociacionId) {
    return (
      <SafeAreaView
        edges={["top", "left", "right"]}
        style={[styles.safe, { backgroundColor: colors.background }]}
      >
        <ScrollView contentContainerStyle={styles.container}>
          <WorkshopScreenHeader
            onBack={onBack}
            section="Trazabilidad"
            badgeIcon="git-merge-outline"
            title="Traza"
            subtitle="Registro de trazabilidad operativa."
          />
          <View
            style={[
              styles.emptyBlock,
              {
                backgroundColor: colors.cardBackground,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons
              name="git-merge-outline"
              size={rf(32)}
              color={colors.textTertiary}
            />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              Sin asociación activa
            </Text>
            <Text style={[styles.emptyMsg, { color: colors.textSecondary }]}>
              Selecciona una asociación desde Inicio para ver la trazabilidad.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      <FlatList
        data={loading ? [] : filtered}
        keyExtractor={(item, idx) => String(item.id ?? idx)}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={10}
        windowSize={7}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <WorkshopScreenHeader
              onBack={onBack}
              section="Trazabilidad"
              badgeIcon="git-merge-outline"
              title="Traza"
              subtitle={
                activeAssociation?.nombre ||
                "Registro de movimientos operativos"
              }
              rightAction={{
                icon: "share-outline",
                label: "Exportar traza",
                onPress: exportTraza,
              }}
            />
            <TrazaFilters
              unitLabel={
                selectedUnitId
                  ? initialUnit?.numero_unidad ||
                    initialUnit?.placa ||
                    selectedUnitId
                  : null
              }
              startDate={startDate}
              endDate={endDate}
              today={today}
              onChangeStartDate={setStartDate}
              onChangeEndDate={setEndDate}
              searchQuery={searchQuery}
              onChangeSearch={setSearchQuery}
              fiscalOptions={fiscalOptions}
              selectedFiscalId={selectedFiscalId}
              onSelectFiscal={setSelectedFiscalId}
              totalPasajeros={totalPasajeros}
              onRefresh={refresh}
            />
          </View>
        }
        extraData={photoMap}
        renderItem={({ item }) => {
          const photoId = photoMap[String(item.id)];
          return (
            <TrazaRow
              item={item}
              photoSource={
                photoId ? sdk.getAttachmentSource(token, photoId) : null
              }
              onOpenPhoto={() => setViewerPhotoId(photoId)}
            />
          );
        }}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator
              color={colors.primary}
              style={{ marginTop: spacing.lg }}
            />
          ) : (
            <View
              style={[
                styles.emptyBlock,
                {
                  backgroundColor: colors.cardBackground,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons
                name="git-merge-outline"
                size={rf(32)}
                color={colors.textTertiary}
              />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Sin registros
              </Text>
              <Text style={[styles.emptyMsg, { color: colors.textSecondary }]}>
                {startDate && endDate
                  ? startDate === endDate
                    ? `No hay registros el ${formatDisplayDate(startDate)}. Cambia las fechas para ver otros días.`
                    : `No hay registros entre ${formatDisplayDate(startDate)} y ${formatDisplayDate(endDate)}, o no coinciden con la búsqueda.`
                  : "No hay trazas que coincidan con los filtros aplicados."}
              </Text>
            </View>
          )
        }
      />
      <PhotoViewerModal
        source={
          viewerPhotoId ? sdk.getAttachmentSource(token, viewerPhotoId) : null
        }
        onClose={() => setViewerPhotoId(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listHeader: { gap: spacing.md },
  container: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xxl * 2,
  },
  emptyBlock: {
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.md,
  },
  emptyTitle: { fontSize: rf(16), fontWeight: "800" },
  emptyMsg: { fontSize: rf(13), textAlign: "center", lineHeight: rf(19) },
});
