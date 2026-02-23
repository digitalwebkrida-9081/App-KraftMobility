import React, { useEffect, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Platform,
  Image,
} from "react-native";
import { useAppDispatch, useAppSelector } from "@/store";
import { fetchTickets } from "@/store/ticketSlice";
import { Colors } from "@/constants/Colors";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ticket } from "@/services/ticket";
import { useRouter } from "expo-router";
import { FontAwesome } from "@expo/vector-icons";
import { hasPermission } from "@/utils/rolePermissions";

const StatusBadge = ({ status }: { status: string }) => {
  let backgroundColor = "#e0e0e0";
  let textColor = "#333";

  switch (status) {
    case "Pending":
      backgroundColor = "#fff3cd";
      textColor = "#856404";
      break;
    case "In Progress":
      backgroundColor = "#d1ecf1";
      textColor = "#0c5460";
      break;
    case "Completed":
      backgroundColor = "#d4edda";
      textColor = "#155724";
      break;
    case "Rejected":
      backgroundColor = "#f8d7da";
      textColor = "#721c24";
      break;
  }

  return (
    <View style={[styles.badge, { backgroundColor }]}>
      <Text style={[styles.badgeText, { color: textColor }]}>{status}</Text>
    </View>
  );
};

const PriorityBadge = ({ priority }: { priority: string }) => {
  let color = "#333";
  switch (priority) {
    case "Low":
      color = "#2eb85c";
      break;
    case "Medium":
      color = "#f9b115";
      break;
    case "High":
      color = "#e55353";
      break;
    case "Urgent":
      color = "#e55353";
      break; // Same as high for now, or darker
  }
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: color,
          marginRight: 4,
        }}
      />
      <Text style={{ fontSize: 12, color: "#666" }}>{priority}</Text>
    </View>
  );
};

export default function TicketsScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { items: tickets, loading } = useAppSelector((state) => state.tickets);
  const { user } = useAppSelector((state) => state.auth);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState("All");

  // Check if user can create tickets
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

  const filteredTickets = tickets.filter((ticket) => {
    if (activeFilter === "All") return true;
    return ticket.status === activeFilter;
  });

  const FilterButton = ({ title }: { title: string }) => (
    <TouchableOpacity
      style={[
        styles.filterButton,
        activeFilter === title && styles.filterButtonActive,
      ]}
      onPress={() => setActiveFilter(title)}
    >
      <Text
        style={[
          styles.filterText,
          activeFilter === title && styles.filterTextActive,
        ]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );

  const renderItem = ({ item }: { item: Ticket }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => {
        router.push(`/ticket/${item.id}`);
      }}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.ticketId}>#{item.ticketId}</Text>
        <StatusBadge status={item.status} />
      </View>

      <Text style={styles.serviceName}>
        {item.service || "General Service"}
      </Text>
      <Text style={styles.description} numberOfLines={2}>
        {item.description}
      </Text>

      <View style={styles.cardFooter}>
        <View style={styles.footerItem}>
          <FontAwesome
            name="user"
            size={12}
            color="#666"
            style={{ marginRight: 4 }}
          />
          <Text style={styles.footerText}>{item.name}</Text>
        </View>
        <View style={styles.footerItem}>
          <PriorityBadge priority={item.priority} />
        </View>
      </View>
      <Text style={styles.date}>
        {new Date(item.createdAt).toLocaleDateString()}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Image
          source={require("../../assets/images/logo.png")}
          style={styles.headerLogo}
          resizeMode="contain"
        />
        <Text style={styles.title}>All Tickets</Text>
      </View>

      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={["All", "Pending", "In Progress", "Completed", "Rejected"]}
          keyExtractor={(item) => item}
          renderItem={({ item }) => <FilterButton title={item} />}
          contentContainerStyle={styles.filterList}
        />
      </View>

      <FlatList
        data={filteredTickets}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No tickets found</Text>
            </View>
          ) : null
        }
      />

      {/* Floating Action Button - Only show for roles that can create tickets */}
      {canCreate && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => router.push("/create-ticket")}
        >
          <FontAwesome name="plus" size={24} color="#fff" />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    padding: 16,
    paddingBottom: 8,
    backgroundColor: Colors.light.background,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  headerLogo: {
    width: 120,
    height: 40,
    marginBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: Colors.light.text,
  },
  listContent: {
    padding: 16,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: "#f0f0f0",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  ticketId: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
  },
  serviceName: {
    fontSize: 18,
    fontWeight: "bold",
    color: Colors.light.text,
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#f5f5f5",
  },
  footerItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  footerText: {
    fontSize: 12,
    color: "#666",
  },
  date: {
    fontSize: 10,
    color: "#999",
    position: "absolute",
    bottom: 16,
    right: 16,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 40,
  },
  emptyText: {
    fontSize: 16,
    color: "#666",
  },
  filterContainer: {
    backgroundColor: "#fff",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  filterList: {
    paddingHorizontal: 16,
    gap: 12,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#f5f5f5",
    borderWidth: 1,
    borderColor: "#eee",
  },
  filterButtonActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  filterText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "600",
  },
  filterTextActive: {
    color: "#fff",
  },
  fab: {
    position: "absolute",
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.light.primary,
    justifyContent: "center",
    alignItems: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
});
