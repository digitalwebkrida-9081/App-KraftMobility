import React, { useEffect, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Image,
  Modal,
} from "react-native";
import { useAppDispatch, useAppSelector } from "@/store";
import { fetchTickets } from "@/store/ticketSlice";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ticket } from "@/services/ticket";
import { useRouter } from "expo-router";
import { FontAwesome } from "@expo/vector-icons";
import { hasPermission } from "@/utils/rolePermissions";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";

const StatusBadge = ({ status }: { status: string }) => {
  let backgroundColor = "#F3F4F6";
  let textColor = "#4B5563";
  let borderColor = "#E5E7EB";

  switch (status) {
    case "Pending":
      backgroundColor = "#FEF3C7";
      textColor = "#D97706";
      borderColor = "#FDE68A";
      break;
    case "In Progress":
      backgroundColor = "#DBEAFE";
      textColor = "#2563EB";
      borderColor = "#BFDBFE";
      break;
    case "Completed":
      backgroundColor = "#D1FAE5";
      textColor = "#059669";
      borderColor = "#A7F3D0";
      break;
    case "Rejected":
      backgroundColor = "#FEE2E2";
      textColor = "#DC2626";
      borderColor = "#FECACA";
      break;
  }

  return (
    <View style={[styles.badge, { backgroundColor, borderColor }]}>
      <Text style={[styles.badgeText, { color: textColor }]}>{status}</Text>
    </View>
  );
};

const getCardColorStyle = (status: string) => {
  switch (status) {
    case "Pending":
      return { backgroundColor: "#FFFBEB", borderColor: "#FDE68A" };
    case "In Progress":
      return { backgroundColor: "#EFF6FF", borderColor: "#BFDBFE" };
    case "Completed":
      return { backgroundColor: "#F0FDF4", borderColor: "#BBF7D0" };
    case "Rejected":
      return { backgroundColor: "#FEF2F2", borderColor: "#FECACA" };
    default:
      return {
        backgroundColor: "#FFFFFF",
        borderColor: "rgba(229, 231, 235, 0.5)",
      };
  }
};

export default function TicketsScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { items: tickets, loading } = useAppSelector((state) => state.tickets);
  const { user } = useAppSelector((state) => state.auth);
  const [refreshing, setRefreshing] = useState(false);
  const [activeStatus, setActiveStatus] = useState("All");
  const [activeService, setActiveService] = useState("All");
  const [activeCity, setActiveCity] = useState("All");
  const [activeSort, setActiveSort] = useState("Newest");
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const canCreate = user?.role
    ? hasPermission(user.role, "canCreateTicket")
    : false;

  useEffect(() => {
    dispatch(fetchTickets());
  }, [dispatch]);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await dispatch(fetchTickets());
    setRefreshing(false);
  }, [dispatch]);

  const availableServices = [
    "All",
    ...Array.from(new Set(tickets.map((t) => t.service || "General Service"))),
  ];

  const availableCities = [
    "All",
    ...Array.from(
      new Set(
        tickets.map((t) => {
          const userObj = t.userDetails as any;
          return userObj?.location || userObj?.propertyAddress || "Unknown";
        }),
      ),
    ),
  ];

  const filteredTickets = tickets
    .filter((ticket) => {
      if (activeStatus !== "All" && ticket.status !== activeStatus)
        return false;

      if (
        activeService !== "All" &&
        (ticket.service || "General Service") !== activeService
      )
        return false;

      if (activeCity !== "All") {
        const userObj = ticket.userDetails as any;
        const city = userObj?.location || userObj?.propertyAddress || "Unknown";
        if (city !== activeCity) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (activeSort === "Oldest") {
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(); // Newest is default
    });

  const FilterButton = ({ title }: { title: string }) => {
    const isActive = activeStatus === title;
    return (
      <TouchableOpacity
        style={[styles.filterButton, isActive && styles.filterButtonActive]}
        onPress={() => setActiveStatus(title)}
      >
        <Text style={[styles.filterText, isActive && styles.filterTextActive]}>
          {title}
        </Text>
      </TouchableOpacity>
    );
  };

  const FilterChip = ({
    title,
    isActive,
    onPress,
  }: {
    title: string;
    isActive: boolean;
    onPress: () => void;
  }) => (
    <TouchableOpacity
      style={[styles.filterChip, isActive && styles.filterChipActive]}
      onPress={onPress}
    >
      <Text
        style={[styles.filterChipText, isActive && styles.filterChipTextActive]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );

  const renderItem = ({ item, index }: { item: Ticket; index: number }) => (
    <Animated.View
      entering={FadeInUp.delay(index * 100)
        .duration(500)
        .springify()}
    >
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => {
          router.push(`/ticket/${item.id}`);
        }}
      >
        <View style={[styles.card, getCardColorStyle(item.status)]}>
          <View style={styles.cardHeader}>
            <View style={styles.idContainer}>
              <FontAwesome name="hashtag" size={12} color="#6B7280" />
              <Text style={styles.ticketId}>{item.ticketId}</Text>
            </View>
            <View style={styles.dateContainer}>
              <FontAwesome name="calendar-o" size={12} color="#9CA3AF" />
              <Text style={styles.dateText}>
                {new Date(item.createdAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </Text>
            </View>
          </View>

          <View style={styles.mainContent}>
            <View style={styles.titleRow}>
              <Text style={styles.serviceName} numberOfLines={1}>
                {item.service || "General Service"}
              </Text>
              <StatusBadge status={item.status} />
            </View>
            <Text style={styles.description} numberOfLines={2}>
              {item.description}
            </Text>
          </View>

          <View
            style={[
              styles.cardFooter,
              user?.role === "End-User" && { justifyContent: "flex-end" },
            ]}
          >
            {user?.role !== "End-User" && (
              <View style={styles.userInfo}>
                <View style={styles.avatarContainer}>
                  <Text style={styles.avatarText}>
                    {(
                      (item.userDetails as any)?.username ||
                      item.name ||
                      item.userEmail ||
                      "U"
                    )
                      .charAt(0)
                      .toUpperCase()}
                  </Text>
                </View>
                <View style={styles.userDetails}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {(item.userDetails as any)?.username ||
                      item.name ||
                      item.userEmail?.split("@")[0] ||
                      "Unknown User"}
                  </Text>
                  <Text style={styles.userEmail} numberOfLines={1}>
                    {item.userEmail || "No Email"}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <Animated.View
          entering={FadeInDown.duration(600).springify()}
          style={styles.header}
        >
          <View style={styles.headerTitleRow}>
            <View style={styles.headerTextContent}>
              <Text style={styles.title} numberOfLines={1}>
                All Tickets
              </Text>
              <Text style={styles.subtitle}>
                {filteredTickets.length} Tickets found
              </Text>
            </View>
            <TouchableOpacity
              style={styles.filterTriggerButton}
              onPress={() => setFilterModalVisible(true)}
            >
              <FontAwesome name="sliders" size={16} color="#4B5563" />
              <Text style={styles.filterTriggerText}>Filter</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(200).duration(600).springify()}
          style={styles.filterContainer}
        >
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={["All", "Pending", "In Progress", "Completed", "Rejected"]}
            keyExtractor={(item) => item}
            renderItem={({ item }) => <FilterButton title={item} />}
            contentContainerStyle={styles.filterList}
          />
        </Animated.View>

        <FlatList
          data={filteredTickets}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#9CA3AF"
            />
          }
          ListEmptyComponent={
            !loading ? (
              <Animated.View
                entering={FadeInUp.duration(600)}
                style={styles.emptyContainer}
              >
                <FontAwesome
                  name="inbox"
                  size={48}
                  color="#D1D5DB"
                  style={styles.emptyIcon}
                />
                <Text style={styles.emptyText}>No tickets found</Text>
              </Animated.View>
            ) : null
          }
        />

        {canCreate && (
          <Animated.View
            entering={FadeInUp.delay(400).duration(600).springify()}
            style={styles.fabContainer}
          >
            <TouchableOpacity
              style={styles.fab}
              activeOpacity={0.8}
              onPress={() => router.push("/create-ticket")}
            >
              <View style={styles.fabGradient}>
                <FontAwesome name="plus" size={20} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Filter & Sort Modal */}
        <Modal visible={filterModalVisible} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Filter & Sort</Text>
                <TouchableOpacity
                  onPress={() => setFilterModalVisible(false)}
                  style={styles.closeIconBtn}
                >
                  <FontAwesome name="times" size={20} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <View style={styles.filterSection}>
                <Text style={styles.filterSectionTitle}>Sort By</Text>
                <View style={styles.filterOptionsWrapper}>
                  {["Newest", "Oldest"].map((item) => (
                    <FilterChip
                      key={item}
                      title={item}
                      isActive={activeSort === item}
                      onPress={() => setActiveSort(item)}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.filterSection}>
                <Text style={styles.filterSectionTitle}>Service</Text>
                <View style={styles.filterOptionsWrapper}>
                  {availableServices.map((item) => (
                    <FilterChip
                      key={item}
                      title={item}
                      isActive={activeService === item}
                      onPress={() => setActiveService(item)}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.filterSection}>
                <Text style={styles.filterSectionTitle}>City</Text>
                <View style={styles.filterOptionsWrapper}>
                  {availableCities.map((item) => (
                    <FilterChip
                      key={item}
                      title={item}
                      isActive={activeCity === item}
                      onPress={() => setActiveCity(item)}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={styles.clearFilterButton}
                  onPress={() => {
                    setActiveSort("Newest");
                    setActiveStatus("All");
                    setActiveService("All");
                    setActiveCity("All");
                  }}
                >
                  <Text style={styles.clearFilterText}>Clear All</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.applyFilterButton}
                  onPress={() => setFilterModalVisible(false)}
                >
                  <Text style={styles.applyFilterText}>Apply Filters</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  safeArea: {
    flex: 1,
  },
  header: {
    padding: 24,
    paddingBottom: 16,
  },
  headerTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTextContent: {
    flex: 1,
    paddingRight: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#111827",
  },
  subtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 4,
  },
  filterTriggerButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  filterTriggerText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4B5563",
  },
  listContent: {
    padding: 20,
    paddingBottom: 100,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(229, 231, 235, 0.5)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  idContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  ticketId: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4B5563",
  },
  dateContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dateText: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500",
  },
  mainContent: {
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
    gap: 12,
  },
  serviceName: {
    flex: 1,
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  description: {
    fontSize: 14,
    color: "#4B5563",
    lineHeight: 22,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 12,
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#EFF6FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  avatarText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#2563EB",
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 13,
    fontWeight: "600",
    color: "#374151",
  },
  userEmail: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  filterContainer: {
    paddingVertical: 12,
  },
  filterList: {
    paddingHorizontal: 20,
    gap: 10,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  filterButtonActive: {
    backgroundColor: "#2563EB",
    borderColor: "#2563EB",
  },
  filterText: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
  },
  filterTextActive: {
    color: "#FFFFFF",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
  },
  emptyIcon: {
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    color: "#6B7280",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
  },
  closeIconBtn: {
    padding: 4,
  },
  filterSection: {
    marginBottom: 24,
  },
  filterSectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 12,
  },
  filterOptionsWrapper: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "transparent",
  },
  filterChipActive: {
    backgroundColor: "#EFF6FF",
    borderColor: "#BFDBFE",
  },
  filterChipText: {
    fontSize: 14,
    color: "#4B5563",
    fontWeight: "500",
  },
  filterChipTextActive: {
    color: "#2563EB",
    fontWeight: "600",
  },
  modalActionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    gap: 12,
  },
  clearFilterButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    backgroundColor: "#F3F4F6",
  },
  clearFilterText: {
    color: "#4B5563",
    fontSize: 16,
    fontWeight: "600",
  },
  applyFilterButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    backgroundColor: "#2563EB",
  },
  applyFilterText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  fabContainer: {
    position: "absolute",
    bottom: 24,
    right: 24,
    zIndex: 10,
  },
  fab: {
    shadowColor: "#2563EB",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#2563EB",
    justifyContent: "center",
    alignItems: "center",
  },
});
