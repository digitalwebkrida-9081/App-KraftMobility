import React, { useEffect } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Dimensions,
  Text,
  Image,
} from "react-native";
import { ThemedText } from "@/components/ThemedText";
import { useAppDispatch, useAppSelector } from "@/store";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/constants/Colors";
import { StatsCard } from "@/components/StatsCard";
import { fetchTicketStats } from "@/store/ticketSlice";
import { PieChart } from "react-native-chart-kit";

// Dummy data mirroring the web dashboard
const widgetData = [
  {
    title: "Users",
    value: "26K",
    percentage: "-12.4%",
    isIncrease: false,
    color: "#321fdb", // Primary
    chartType: "line" as const,
    data: [65, 59, 84, 84, 51, 55, 40],
  },
  {
    title: "Income",
    value: "$6.200",
    percentage: "40.9%",
    isIncrease: true,
    color: "#3399ff", // Info
    chartType: "line" as const,
    data: [1, 18, 9, 17, 34, 22, 11],
  },
  {
    title: "Conversion Rate",
    value: "2.49%",
    percentage: "84.7%",
    isIncrease: true,
    color: "#f9b115", // Warning
    chartType: "line" as const,
    data: [78, 81, 80, 45, 34, 12, 40],
  },
  {
    title: "Sessions",
    value: "44K",
    percentage: "-23.6%",
    isIncrease: false,
    color: "#e55353", // Danger
    chartType: "bar" as const,
    data: [78, 81, 80, 45, 34, 12, 40, 85, 65, 23, 12, 98, 34, 84, 67, 82],
  },
];

export default function DashboardScreen() {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { stats, loading } = useAppSelector(
    (state: any) =>
      state.tickets || {
        stats: { pending: 0, inProgress: 0, completed: 0 },
        loading: false,
      },
  );
  const [refreshing, setRefreshing] = React.useState(false);

  // Initial load
  useEffect(() => {
    dispatch(fetchTicketStats());
  }, [dispatch]);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await dispatch(fetchTicketStats());
    setRefreshing(false);
  }, [dispatch]);

  const pieChartData = [
    {
      name: "Pending",
      population: stats.pending,
      color: "#e55353", // Danger
      legendFontColor: "#7F7F7F",
      legendFontSize: 12,
    },
    {
      name: "In Progress",
      population: stats.inProgress,
      color: "#f9b115", // Warning
      legendFontColor: "#7F7F7F",
      legendFontSize: 12,
    },
    {
      name: "Completed",
      population: stats.completed,
      color: "#2eb85c", // Success
      legendFontColor: "#7F7F7F",
      legendFontSize: 12,
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <Image
            source={require("../../assets/images/logo.png")}
            style={styles.headerLogo}
            resizeMode="contain"
          />
          <ThemedText type="title">Dashboard</ThemedText>
          {user && (
            <ThemedText style={styles.greeting}>
              Hi, {user.username || user.email}
            </ThemedText>
          )}
        </View>

        <View style={styles.grid}>
          {widgetData.map((widget, index) => (
            <View key={index} style={styles.cardWrapper}>
              <StatsCard {...widget} />
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <ThemedText type="subtitle">Ticket Overview</ThemedText>
          <View style={styles.chartCard}>
            <PieChart
              data={pieChartData}
              width={Dimensions.get("window").width - 64}
              height={220}
              chartConfig={{
                backgroundColor: "#ffffff",
                backgroundGradientFrom: "#ffffff",
                backgroundGradientTo: "#ffffff",
                color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
              }}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
  },
  headerLogo: {
    width: 120,
    height: 40,
    marginBottom: 10,
  },
  greeting: {
    fontSize: 16,
    color: Colors.light.secondary,
    marginTop: 4,
  },
  grid: {
    gap: 16,
  },
  cardWrapper: {
    marginBottom: 0,
  },
  section: {
    marginTop: 24,
  },
  chartCard: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 16,
    marginTop: 12,
    alignItems: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
});
