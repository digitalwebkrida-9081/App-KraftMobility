import React, { useEffect, useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ratingService } from "@/services/rating";
import { useAppDispatch, useAppSelector } from "@/store";
import { fetchTickets } from "@/store/ticketSlice";
import { userService, User } from "@/services/user";
import { FontAwesome } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";

export default function ReviewsScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { items: tickets } = useAppSelector((state) => state.tickets);
  const [ratings, setRatings] = useState<any[]>([]);
  const [operators, setOperators] = useState<User[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedReview, setSelectedReview] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const [activeSort, setActiveSort] = useState("Newest");
  const [activeService, setActiveService] = useState("All");
  const [activeCity, setActiveCity] = useState("All");
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const fetchData = async () => {
    try {
      const ops = await userService.getOperators();
      setOperators(ops);
      await dispatch(fetchTickets());
      const res = await ratingService.getAllRatings();
      setRatings(res || []);
    } catch (err) {
      console.error("Failed to fetch reviews data", err);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [dispatch]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const getDetailedRatings = () => {
    let result = ratings.map((rating) => {
      const ticket = tickets.find(
        (t) => String(t.id) === String(rating.ticketId),
      );
      const userObj = ticket ? (ticket.userDetails as any) : null;
      const operator = operators.find(
        (op) => String(op.id) === String(ticket?.assignedTo),
      );

      return {
        ...rating,
        ticketService: ticket?.service || "Unknown",
        description: ticket?.description || "",
        customerName: userObj?.username || ticket?.userEmail || "Unknown",
        customerCity:
          userObj?.location || userObj?.propertyAddress || "Unknown",
        customerLocation: userObj?.location || "N/A",
        customerPropertyAddress: userObj?.propertyAddress || "N/A",
        operatorName: ticket?.assignedToName || "Unassigned",
        createdAt: rating.createdAt,
      };
    });

    if (activeService !== "All") {
      result = result.filter((r) => r.ticketService === activeService);
    }

    if (activeCity !== "All") {
      result = result.filter((r) => r.customerCity === activeCity);
    }

    return result.sort((a, b) => {
      if (activeSort === "Highest Rated") return b.rating - a.rating;
      if (activeSort === "Lowest Rated") return a.rating - b.rating;
      if (activeSort === "Oldest")
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(); // Newest
    });
  };

  const detailedRatings = getDetailedRatings();

  const availableServices = [
    "All",
    ...Array.from(
      new Set(
        ratings.map((rating) => {
          const ticket = tickets.find(
            (t) => String(t.id) === String(rating.ticketId),
          );
          return ticket?.service || "Unknown";
        }),
      ),
    ),
  ];

  const availableCities = [
    "All",
    ...Array.from(
      new Set(detailedRatings.map((rating) => rating.customerCity)),
    ),
  ];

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

  const getInitials = (name: string) => {
    if (!name || name === "Unknown") return "U";
    const parts = name.trim().split(" ");
    if (parts.length > 1) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const getCardColorStyle = (rating: number) => {
    if (rating >= 4) {
      return { backgroundColor: "#F0FDF4", borderColor: "#BBF7D0" };
    }
    if (rating === 3) {
      return { backgroundColor: "#FFFBEB", borderColor: "#FDE68A" };
    }
    return { backgroundColor: "#FEF2F2", borderColor: "#FECACA" };
  };

  const renderItem = ({ item, index }: { item: any; index: number }) => (
    <Animated.View entering={FadeInUp.delay(index * 50).duration(400)}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => {
          setSelectedReview(item);
          setModalVisible(true);
        }}
        style={[styles.card, getCardColorStyle(item.rating)]}
      >
        <View style={styles.cardHeader}>
          <View style={styles.userInfo}>
            <View style={styles.avatarContainer}>
              <Text style={styles.avatarText}>
                {getInitials(item.customerName)}
              </Text>
            </View>
            <View style={styles.userMeta}>
              <Text style={styles.customerName} numberOfLines={1}>
                {item.customerName}
              </Text>
              <Text style={styles.dateText}>
                {new Date(item.createdAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </Text>
            </View>
          </View>
          <View style={styles.ratingBadge}>
            <Text style={styles.ratingText}>{item.rating}</Text>
            <FontAwesome name="star" size={12} color="#F59E0B" />
          </View>
        </View>

        <View style={styles.cardBody}>
          <Text
            style={[
              styles.feedbackText,
              !item.feedback && styles.emptyFeedbackText,
            ]}
            numberOfLines={3}
          >
            {item.feedback ? `"${item.feedback}"` : "No feedback provided."}
          </Text>
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.serviceBadge}>
            <FontAwesome
              name="wrench"
              size={10}
              color="#3B82F6"
              style={{ marginRight: 4 }}
            />
            <Text
              style={styles.serviceText}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {item.ticketService}
            </Text>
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
                Review & Feedback
              </Text>
              <Text style={styles.subtitle}>
                {detailedRatings.length} Total Reviews found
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

        <FlatList
          data={detailedRatings}
          renderItem={renderItem}
          keyExtractor={(item, index) => item._id || index.toString()}
          contentContainerStyle={[
            styles.listContent,
            detailedRatings.length === 0 && { flex: 1 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#9CA3AF"
            />
          }
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <Animated.View
              entering={FadeInUp.duration(600)}
              style={styles.emptyContainer}
            >
              <FontAwesome
                name="comment-o"
                size={48}
                color="#D1D5DB"
                style={{ marginBottom: 16 }}
              />
              <Text style={styles.emptyText}>No reviews found</Text>
            </Animated.View>
          }
        />

        {/* Review Details Modal */}
        <Modal visible={modalVisible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Review Details</Text>
                <TouchableOpacity
                  onPress={() => setModalVisible(false)}
                  style={styles.closeIconBtn}
                >
                  <FontAwesome name="times" size={20} color="#6B7280" />
                </TouchableOpacity>
              </View>

              {selectedReview && (
                <View style={styles.detailsContainer}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Ticket ID</Text>
                    <Text style={styles.detailValue}>
                      #{selectedReview.ticketId}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Service</Text>
                    <Text style={styles.detailValue}>
                      {selectedReview.ticketService}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Customer</Text>
                    <Text style={styles.detailValue}>
                      {selectedReview.customerName}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>
                      Location (City / Area)
                    </Text>
                    <Text style={styles.detailValue}>
                      {selectedReview.customerLocation}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Property Address</Text>
                    <Text style={styles.detailValue}>
                      {selectedReview.customerPropertyAddress}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Operator</Text>
                    <Text style={styles.detailValue}>
                      {selectedReview.operatorName}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Date</Text>
                    <Text style={styles.detailValue}>
                      {new Date(selectedReview.createdAt).toLocaleString(
                        undefined,
                        {
                          dateStyle: "medium",
                          timeStyle: "short",
                        },
                      )}
                    </Text>
                  </View>

                  <View style={styles.ratingSection}>
                    <View style={styles.starsContainer}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <FontAwesome
                          key={star}
                          name="star"
                          size={24}
                          color={
                            star <= selectedReview.rating
                              ? "#F59E0B"
                              : "#D1D5DB"
                          }
                          style={{ marginHorizontal: 4 }}
                        />
                      ))}
                    </View>
                    <Text style={styles.ratingValueText}>
                      {selectedReview.rating} out of 5
                    </Text>
                  </View>

                  <View style={styles.feedbackSection}>
                    <Text style={styles.detailLabel}>Feedback</Text>
                    <View style={styles.fullFeedbackBox}>
                      <Text style={styles.fullFeedbackText}>
                        {selectedReview.feedback || "No feedback provided."}
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.modalBtnSecondary}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.modalBtnSecondaryText}>Close</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalBtnPrimary}
                  onPress={() => {
                    setModalVisible(false);
                    router.push(`/ticket/${selectedReview.ticketId}`);
                  }}
                >
                  <Text style={styles.modalBtnText}>View Ticket</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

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
                  {["Newest", "Oldest", "Highest Rated", "Lowest Rated"].map(
                    (item) => (
                      <FilterChip
                        key={item}
                        title={item}
                        isActive={activeSort === item}
                        onPress={() => setActiveSort(item)}
                      />
                    ),
                  )}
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
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(229, 231, 235, 0.5)",
    boxShadow: "0px 2px 8px rgba(0, 0, 0, 0.05)",
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#EFF6FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: {
    color: "#2563EB",
    fontSize: 14,
    fontWeight: "700",
  },
  userMeta: {
    flex: 1,
  },
  customerName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 2,
  },
  dateText: {
    fontSize: 12,
    color: "#6B7280",
  },
  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFBEB",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
    borderWidth: 1,
    borderColor: "#FEF3C7",
  },
  ratingText: {
    color: "#D97706",
    fontSize: 13,
    fontWeight: "700",
  },
  cardBody: {
    marginBottom: 16,
    paddingLeft: 52,
  },
  feedbackText: {
    fontSize: 14,
    color: "#374151",
    lineHeight: 22,
    fontStyle: "italic",
  },
  emptyFeedbackText: {
    color: "#9CA3AF",
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 52,
    gap: 8,
    flexWrap: "wrap",
  },
  serviceBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    flexShrink: 1,
  },
  serviceText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#2563EB",
    flexShrink: 1,
  },
  idBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    flexShrink: 1,
  },
  ticketId: {
    fontSize: 11,
    fontWeight: "600",
    color: "#4B5563",
    flexShrink: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
  },
  emptyText: {
    fontSize: 16,
    color: "#6B7280",
    marginTop: 12,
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
  detailsContainer: {
    gap: 0,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  detailLabel: {
    fontSize: 14,
    color: "#6B7280",
  },
  detailValue: {
    fontSize: 14,
    color: "#111827",
    fontWeight: "500",
  },
  ratingSection: {
    marginTop: 24,
    alignItems: "center",
  },
  starsContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  ratingValueText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4B5563",
  },
  feedbackSection: {
    paddingVertical: 20,
  },
  fullFeedbackBox: {
    marginTop: 8,
    backgroundColor: "#F9FAFB",
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  fullFeedbackText: {
    fontSize: 15,
    lineHeight: 24,
    color: "#374151",
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 12,
  },
  modalBtnSecondary: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  modalBtnSecondaryText: {
    color: "#4B5563",
    fontSize: 14,
    fontWeight: "600",
  },
  modalBtnPrimary: {
    flex: 1,
    backgroundColor: "#2563EB",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  modalBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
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
    boxShadow: "0px 1px 2px rgba(0, 0, 0, 0.05)",
    elevation: 2,
  },
  filterTriggerText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4B5563",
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
});
