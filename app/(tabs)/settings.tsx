import React from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  Text,
  TouchableOpacity,
} from "react-native";
import { useAppDispatch, useAppSelector } from "@/store";
import { logoutUser } from "@/store/authSlice";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { FontAwesome } from "@expo/vector-icons";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";

export default function SettingsScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    router.replace("/login");
  };

  const getInitials = (name: string) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const ProfileItem = ({
    icon,
    label,
    value,
    index,
  }: {
    icon: string;
    label: string;
    value: string | undefined;
    index: number;
  }) => {
    if (!value) return null;
    return (
      <Animated.View
        entering={FadeInUp.delay(300 + index * 100)
          .duration(600)
          .springify()}
        style={styles.profileItem}
      >
        <View style={styles.profileIconContainer}>
          <FontAwesome name={icon as any} size={18} color="#2563EB" />
        </View>
        <View style={styles.profileItemText}>
          <Text style={styles.profileLabel}>{label}</Text>
          <Text style={styles.profileValue}>{value}</Text>
        </View>
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            entering={FadeInDown.duration(600).springify()}
            style={styles.header}
          >
            <View style={styles.headerContent}>
              <Text style={styles.title}>Settings</Text>
              <Image
                source={require("../../assets/images/logo.png")}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
          </Animated.View>

          {user && (
            <Animated.View
              entering={FadeInDown.delay(200).duration(600).springify()}
            >
              <View style={styles.profileCard}>
                <View style={styles.avatarContainer}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {user.username ? getInitials(user.username) : "U"}
                    </Text>
                  </View>

                  <View style={styles.userInfo}>
                    <Text style={styles.userName}>
                      {user.username || "User Name"}
                    </Text>
                    <View style={styles.roleBadge}>
                      <Text style={styles.roleText}>{user.role || "User"}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.divider} />

                <ProfileItem
                  index={0}
                  icon="envelope"
                  label="Email"
                  value={user.email}
                />
                <ProfileItem
                  index={1}
                  icon="phone"
                  label="Phone"
                  value={user.phoneNumber}
                />
                <ProfileItem
                  index={2}
                  icon="map-marker"
                  label="Location"
                  value={user.location}
                />
                <ProfileItem
                  index={3}
                  icon="home"
                  label="Property Address"
                  value={user.propertyAddress}
                />
              </View>
            </Animated.View>
          )}

          <Animated.View
            entering={FadeInUp.delay(600).duration(600).springify()}
            style={styles.logoutContainer}
          >
            <TouchableOpacity
              style={styles.logoutButton}
              activeOpacity={0.8}
              onPress={handleLogout}
            >
              <View style={styles.logoutContent}>
                <FontAwesome
                  name="sign-out"
                  size={18}
                  color="#DC2626"
                  style={{ marginRight: 10 }}
                />
                <Text style={styles.logoutText}>Log Out</Text>
              </View>
            </TouchableOpacity>
          </Animated.View>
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
    paddingBottom: 60,
  },
  header: {
    marginBottom: 32,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111827",
  },
  logo: {
    width: 100,
    height: 40,
  },
  profileCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  avatarContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
    gap: 20,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#2563EB",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "700",
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 8,
  },
  roleBadge: {
    backgroundColor: "#DBEAFE",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: "flex-start",
  },
  roleText: {
    color: "#2563EB",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  divider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginBottom: 24,
  },
  profileItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    gap: 16,
  },
  profileIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#DBEAFE",
    justifyContent: "center",
    alignItems: "center",
  },
  profileItemText: {
    flex: 1,
  },
  profileLabel: {
    fontSize: 13,
    color: "#6B7280",
    marginBottom: 4,
    fontWeight: "500",
  },
  profileValue: {
    fontSize: 16,
    color: "#111827",
    fontWeight: "600",
  },
  logoutContainer: {
    marginTop: 40,
  },
  logoutButton: {
    backgroundColor: "#FEF2F2",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  logoutContent: {
    flexDirection: "row",
    height: 56,
    justifyContent: "center",
    alignItems: "center",
  },
  logoutText: {
    color: "#DC2626",
    fontSize: 16,
    fontWeight: "600",
  },
});
