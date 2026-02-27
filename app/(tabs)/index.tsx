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
import { useAppDispatch, useAppSelector } from "@/store";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatsCard } from "@/components/StatsCard";
import { fetchTicketStats } from "@/store/ticketSlice";
import { PieChart, BarChart } from "react-native-chart-kit";
import { userService } from "@/services/user";
import { ratingService } from "@/services/rating";
import Animated, { FadeInDown } from "react-native-reanimated";

export default function DashboardScreen() {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { stats, loading } = useAppSelector(
    (state: any) =>
      state.tickets || {
        stats: { total: 0, pending: 0, inProgress: 0, completed: 0 },
        loading: false,
      },
  );
  const [refreshing, setRefreshing] = React.useState(false);
  const [usersCount, setUsersCount] = React.useState(0);
  const [ratingStats, setRatingStats] = React.useState({
    average: "0",
    counts: [0, 0, 0, 0, 0],
    total: 0,
  });

  const fetchDashboardStats = async () => {
    try {
      if (user?.role === "Admin" || user?.role === "HR") {
        const users = await userService.getAllUsers();
        const count = Array.isArray(users)
          ? users.length
          : (users as any).data?.length || (users as any).totalItems || 0;
        setUsersCount(count);

        const ratings = await ratingService.getAllRatings();
        const counts = [0, 0, 0, 0, 0];
        let sum = 0;
        ratings.forEach((r: any) => {
          if (r.rating >= 1 && r.rating <= 5) {
            counts[r.rating - 1]++;
            sum += r.rating;
          }
        });
        const average =
          ratings.length > 0 ? (sum / ratings.length).toFixed(1) : "0";
        setRatingStats({
          average: average.toString(),
          counts,
          total: ratings.length,
        });
      }
    } catch (error) {
      console.error("Failed to fetch dashboard stats", error);
    }
  };

  useEffect(() => {
    dispatch(fetchTicketStats());
    fetchDashboardStats();
  }, [dispatch]);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await dispatch(fetchTicketStats());
    await fetchDashboardStats();
    setRefreshing(false);
  }, [dispatch]);

  const widgetData = [
    ...(user?.role === "Admin" || user?.role === "HR"
      ? [
          {
            title: "Total Users",
            value: usersCount.toString(),
            color: "#6366F1",
            chartType: "line" as const,
            data: [
              Math.max(0, usersCount - 5),
              Math.max(0, usersCount - 2),
              usersCount,
            ],
            index: 0,
          },
        ]
      : []),
    {
      title: "Total Tickets",
      value: (stats.total || 0).toString(),
      color: "#0EA5E9",
      chartType: "line" as const,
      data: [
        Math.max(0, (stats.total || 0) - 10),
        Math.max(0, (stats.total || 0) - 5),
        stats.total || 0,
      ],
      index: 1,
    },
    {
      title: "Pending Tickets",
      value: (stats.pending || 0).toString(),
      color: "#F59E0B",
      chartType: "line" as const,
      data: [
        Math.max(0, (stats.pending || 0) - 3),
        Math.max(0, (stats.pending || 0) - 1),
        stats.pending || 0,
      ],
      index: 2,
    },
    {
      title: "Completed",
      value: (stats.completed || 0).toString(),
      color: "#10B981",
      chartType: "line" as const,
      data: [
        Math.max(0, (stats.completed || 0) - 5),
        Math.max(0, (stats.completed || 0) - 2),
        stats.completed || 0,
      ],
      index: 3,
    },
  ];

  const pieChartData = [
    {
      name: "Pending",
      population: stats.pending,
      color: "#F59E0B",
      legendFontColor: "#4B5563",
      legendFontSize: 13,
    },
    {
      name: "In Progress",
      population: stats.inProgress,
      color: "#3B82F6",
      legendFontColor: "#4B5563",
      legendFontSize: 13,
    },
    {
      name: "Completed",
      population: stats.completed,
      color: "#10B981",
      legendFontColor: "#4B5563",
      legendFontSize: 13,
    },
  ];

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#9CA3AF"
            />
          }
        >
          <Animated.View
            entering={FadeInDown.duration(600).springify()}
            style={styles.header}
          >
            <View style={styles.headerTop}>
              <View>
                <Text style={styles.greetingTitle}>Welcome back,</Text>
                {user && (
                  <Text style={styles.greetingName}>
                    {user.username || user.email}
                  </Text>
                )}
              </View>
              <Image
                source={require("../../assets/images/logo.png")}
                style={styles.headerLogo}
                resizeMode="contain"
              />
            </View>
          </Animated.View>

          <View style={styles.grid}>
            {widgetData.map((widget, index) => (
              <View key={index} style={styles.cardWrapper}>
                <StatsCard {...widget} index={index + 1} />
              </View>
            ))}
          </View>

          <Animated.View
            entering={FadeInDown.delay(600).duration(600).springify()}
            style={styles.section}
          >
            <Text style={styles.sectionTitle}>Ticket Overview</Text>
            <View style={styles.chartCard}>
              <PieChart
                data={pieChartData}
                width={Dimensions.get("window").width - 56}
                height={220}
                chartConfig={{
                  backgroundColor: "#FFFFFF",
                  backgroundGradientFrom: "#FFFFFF",
                  backgroundGradientTo: "#FFFFFF",
                  color: (opacity = 1) => `rgba(17, 24, 39, ${opacity})`,
                }}
                accessor="population"
                backgroundColor="transparent"
                paddingLeft="15"
                absolute
              />
            </View>
          </Animated.View>

          {(user?.role === "Admin" || user?.role === "HR") && (
            <Animated.View
              entering={FadeInDown.delay(700).duration(600).springify()}
              style={styles.section}
            >
              <View style={styles.reviewHeader}>
                <Text style={styles.sectionTitle}>Review Analytics</Text>
                <View style={styles.ratingBadge}>
                  <Text style={styles.ratingBadgeText}>
                    {ratingStats.average} ★
                  </Text>
                </View>
              </View>
              <Text style={styles.statsSubtitle}>
                Based on {ratingStats.total} total reviews
              </Text>
              <View style={styles.chartCard}>
                <BarChart
                  data={{
                    labels: ["1★", "2★", "3★", "4★", "5★"],
                    datasets: [
                      {
                        data: ratingStats.counts,
                      },
                    ],
                  }}
                  width={Dimensions.get("window").width - 56}
                  height={220}
                  yAxisLabel=""
                  yAxisSuffix=""
                  fromZero
                  showValuesOnTopOfBars
                  chartConfig={{
                    backgroundColor: "#FFFFFF",
                    backgroundGradientFrom: "#FFFFFF",
                    backgroundGradientTo: "#FFFFFF",
                    backgroundGradientFromOpacity: 0,
                    backgroundGradientToOpacity: 0,
                    color: (opacity = 1) => `rgba(37, 99, 235, ${opacity})`,
                    labelColor: (opacity = 1) =>
                      `rgba(107, 114, 128, ${opacity})`,
                    barPercentage: 0.6,
                    propsForLabels: {
                      fontSize: 12,
                      fontWeight: "bold",
                    },
                    propsForBackgroundLines: {
                      strokeWidth: 1,
                      stroke: "#E5E7EB",
                    },
                  }}
                  style={{
                    marginVertical: 8,
                    borderRadius: 16,
                  }}
                />
              </View>
            </Animated.View>
          )}
        </ScrollView>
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
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 28,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  headerLogo: {
    width: 100,
    height: 40,
  },
  greetingTitle: {
    fontSize: 16,
    color: "#6B7280",
    fontWeight: "500",
    marginBottom: 4,
  },
  greetingName: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111827",
    letterSpacing: 0.5,
  },
  grid: {
    gap: 16,
  },
  cardWrapper: {
    marginBottom: 0,
  },
  section: {
    marginTop: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 4,
  },
  reviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  ratingBadge: {
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  ratingBadgeText: {
    color: "#D97706",
    fontWeight: "bold",
    fontSize: 14,
  },
  statsSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 16,
  },
  chartCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
});
