import React from "react";
import { View, Text, StyleSheet, LayoutChangeEvent } from "react-native";
import { Colors } from "@/constants/Colors";
import { LineChart, BarChart } from "react-native-chart-kit";
import { Dimensions } from "react-native";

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
}: StatsCardProps) {
  const [width, setWidth] = React.useState(0);

  const onLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  const chartConfig = {
    backgroundGradientFrom: color,
    backgroundGradientTo: color,
    color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
    strokeWidth: 2,
    barPercentage: 0.5,
    decimalPlaces: 0,
    propsForDots: { r: "0" }, // Hide dots
    propsForBackgroundLines: { strokeWidth: 0 }, // Hide grid lines
    // Add missing properties required by ChartConfig type if necessary, usually these are enough
  };

  const ChartComponent = (chartType === "line" ? LineChart : BarChart) as any;

  return (
    <View style={[styles.card, { backgroundColor: color }]} onLayout={onLayout}>
      <View style={styles.header}>
        <View>
          <Text style={styles.value}>
            {value}{" "}
            <Text style={styles.percentage}>
              ({percentage} {isIncrease ? "↑" : "↓"})
            </Text>
          </Text>
          <Text style={styles.title}>{title}</Text>
        </View>

        {/* Placeholder for menu icon if needed */}
        {/* <IconSymbol name="ellipsis" color="#fff" size={20} /> */}
      </View>

      {width > 0 && (
        <View style={styles.chartContainer}>
          <ChartComponent
            data={{
              labels: labels.length > 0 ? labels : data.map(() => ""),
              datasets: [{ data: data }],
            }}
            width={width} // Use container width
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
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    overflow: "hidden",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
    zIndex: 1,
  },
  value: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
  },
  percentage: {
    fontSize: 14,
    fontWeight: "normal",
  },
  title: {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: 14,
    marginTop: 4,
  },
  chartContainer: {
    marginTop: 8,
    marginHorizontal: -16, // Extend to edges
    marginBottom: -16,
  },
  chart: {
    paddingRight: 0,
    paddingLeft: 0,
  },
});
