import React from "react";
import {
  View,
  StyleSheet,
  Button,
  ScrollView,
  Image,
  Text,
} from "react-native";
import { ThemedText } from "@/components/ThemedText";
import { useAppDispatch, useAppSelector } from "@/store";
import { logoutUser } from "@/store/authSlice";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/constants/Colors";
import { FontAwesome } from "@expo/vector-icons";

export default function SettingsScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    router.replace("/login");
  };

  const getInitials = (name: string) => {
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
  }: {
    icon: string;
    label: string;
    value: string | undefined;
  }) => {
    if (!value) return null;
    return (
      <View style={styles.profileItem}>
        <View style={styles.profileIconContainer}>
          <FontAwesome
            name={icon as any}
            size={16}
            color={Colors.light.primary}
          />
        </View>
        <View style={styles.profileItemText}>
          <Text style={styles.profileLabel}>{label}</Text>
          <Text style={styles.profileValue}>{value}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Image
            source={require("../../assets/images/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
          <ThemedText type="title">Settings</ThemedText>
        </View>

        {user && (
          <View style={styles.profileCard}>
            <View style={styles.avatarContainer}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {user.username ? getInitials(user.username) : "U"}
                </Text>
              </View>
              <View>
                <Text style={styles.userName}>
                  {user.username || "User Name"}
                </Text>
                <View style={styles.roleBadge}>
                  <Text style={styles.roleText}>{user.role || "User"}</Text>
                </View>
              </View>
            </View>

            <View style={styles.divider} />

            <ProfileItem icon="envelope" label="Email" value={user.email} />
            <ProfileItem icon="phone" label="Phone" value={user.phoneNumber} />
            <ProfileItem
              icon="map-marker"
              label="Location"
              value={user.location}
            />
            <ProfileItem
              icon="home"
              label="Property Address"
              value={user.propertyAddress}
            />
          </View>
        )}

        <View style={styles.logoutButton}>
          <Button
            title="Logout"
            onPress={handleLogout}
            color={Colors.light.danger}
          />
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
  logo: {
    width: 120,
    height: 40,
    marginBottom: 20,
  },
  profileCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#f0f0f0",
  },
  avatarContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    gap: 16,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.light.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
  },
  userName: {
    fontSize: 20,
    fontWeight: "bold",
    color: Colors.light.text,
    marginBottom: 4,
  },
  roleBadge: {
    backgroundColor: "#E0E7FF",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: "flex-start",
  },
  roleText: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: "600",
  },
  divider: {
    height: 1,
    backgroundColor: "#eee",
    marginBottom: 20,
  },
  profileItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 16,
  },
  profileIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  profileItemText: {
    flex: 1,
  },
  profileLabel: {
    fontSize: 12,
    color: Colors.light.secondary,
    marginBottom: 2,
  },
  profileValue: {
    fontSize: 15,
    color: Colors.light.text,
    fontWeight: "500",
  },
  logoutButton: {
    marginTop: 24,
  },
});
