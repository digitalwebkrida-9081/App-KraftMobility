import React, { useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  LayoutChangeEvent,
  Dimensions,
} from "react-native";
import { LineChart, BarChart } from "react-native-chart-kit";
import Animated, {
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";

const screenWidth = Dimensions.get("window").width;

interface StatsCardProps {
  title: string;
  value: string;
  percentage?: string;
  isIncrease?: boolean;
  color: string;
  chartType: "line" | "bar";
  data: number[];
  labels?: string[];
  index?: number;
}

export function StatsCard({
  title,
  value,
  percentage,
  isIncrease,
  color,
  chartType,
  data,
  labels = [],
  index = 0,
}: StatsCardProps) {
  const [width, setWidth] = React.useState(0);

  const scale = useSharedValue(0.95);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 12 });
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });

  const onLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  const chartConfig = {
    backgroundColor: "transparent",
    backgroundGradientFrom: "#FFFFFF",
    backgroundGradientTo: "#FFFFFF",
    backgroundGradientFromOpacity: 0,
    backgroundGradientToOpacity: 0,
    color: (opacity = 1) => color,
    strokeWidth: 3,
    barPercentage: 0.5,
    decimalPlaces: 0,
    propsForDots: { r: "0" },
    propsForBackgroundLines: { strokeWidth: 0 },
  };

  const ChartComponent = (chartType === "line" ? LineChart : BarChart) as any;

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 150)
        .duration(600)
        .springify()}
      style={[styles.cardContainer, animatedStyle]}
      onLayout={onLayout}
    >
      <View style={styles.card}>
        <View style={styles.header}>
          <View>
            <View style={styles.valueRow}>
              <Text style={styles.value}>{value}</Text>
              {percentage !== undefined && (
                <View
                  style={[
                    styles.percentageBadge,
                    isIncrease ? styles.badgeSuccess : styles.badgeDanger,
                  ]}
                >
                  <Text
                    style={[
                      styles.percentageText,
                      isIncrease ? styles.textSuccess : styles.textDanger,
                    ]}
                  >
                    {isIncrease ? "↑" : "↓"} {percentage}
                  </Text>
                </View>
              )}
            </View>
            <Text style={styles.title}>{title}</Text>
          </View>
        </View>

        {width > 0 && (
          <View style={styles.chartContainer}>
            <ChartComponent
              data={{
                labels: labels.length > 0 ? labels : data.map(() => ""),
                datasets: [{ data: data }],
              }}
              width={width}
              height={70}
              yAxisLabel=""
              yAxisSuffix=""
              chartConfig={chartConfig}
              bezier={chartType === "line"}
              style={styles.chart}
              withInnerLines={false}
              withOuterLines={false}
              withVerticalLabels={false}
              withHorizontalLabels={false}
              withDots={false}
              withShadow={false}
            />
          </View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    marginBottom: 16,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
    zIndex: 1,
  },
  valueRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  value: {
    color: "#111827",
    fontSize: 28,
    fontWeight: "700",
  },
  percentageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 10,
  },
  badgeSuccess: {
    backgroundColor: "#D1FAE5",
  },
  badgeDanger: {
    backgroundColor: "#FEE2E2",
  },
  percentageText: {
    fontSize: 12,
    fontWeight: "bold",
  },
  textSuccess: {
    color: "#059669",
  },
  textDanger: {
    color: "#DC2626",
  },
  title: {
    color: "#6B7280",
    fontSize: 14,
    marginTop: 6,
    fontWeight: "500",
  },
  chartContainer: {
    marginTop: 4,
    marginHorizontal: -20,
    marginBottom: -20,
  },
  chart: {
    paddingRight: 0,
    paddingLeft: 0,
  },
});
