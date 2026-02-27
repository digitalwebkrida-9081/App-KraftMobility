import { Stack } from "expo-router";
import { Provider } from "react-redux";
import { store, useAppDispatch, useAppSelector, RootState } from "../store";
import { useEffect, useState } from "react";
import { useRouter, useSegments } from "expo-router";
import { loadUser } from "@/store/authSlice";
import { View, ActivityIndicator, Text, StyleSheet } from "react-native";
import { Colors } from "@/constants/Colors";
import { FontAwesome } from "@expo/vector-icons";

import Toast, { ToastConfig } from "react-native-toast-message";

const styles = StyleSheet.create({
  toastContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#111827", // Dark elegant background
    borderRadius: 100, // Pill shape
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 20,
    width: "90%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
    borderWidth: 1,
    borderColor: "#374151",
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
    justifyContent: "center",
  },
  toastTitle: {
    color: "#F9FAFB",
    fontSize: 15,
    fontWeight: "700",
  },
  toastMessage: {
    color: "#9CA3AF",
    fontSize: 13,
    marginTop: 2,
  },
});

const toastConfig: ToastConfig = {
  success: ({ text1, text2 }) => (
    <View style={styles.toastContainer}>
      <View style={[styles.iconContainer, { backgroundColor: "#10B98120" }]}>
        <FontAwesome name="check" size={18} color="#10B981" />
      </View>
      <View style={styles.textContainer}>
        {text1 ? <Text style={styles.toastTitle}>{text1}</Text> : null}
        {text2 ? <Text style={styles.toastMessage}>{text2}</Text> : null}
      </View>
    </View>
  ),
  error: ({ text1, text2 }) => (
    <View style={styles.toastContainer}>
      <View style={[styles.iconContainer, { backgroundColor: "#EF444420" }]}>
        <FontAwesome name="exclamation" size={18} color="#EF4444" />
      </View>
      <View style={styles.textContainer}>
        {text1 ? <Text style={styles.toastTitle}>{text1}</Text> : null}
        {text2 ? <Text style={styles.toastMessage}>{text2}</Text> : null}
      </View>
    </View>
  ),
  info: ({ text1, text2 }) => (
    <View style={styles.toastContainer}>
      <View style={[styles.iconContainer, { backgroundColor: "#3B82F620" }]}>
        <FontAwesome name="info" size={18} color="#3B82F6" />
      </View>
      <View style={styles.textContainer}>
        {text1 ? <Text style={styles.toastTitle}>{text1}</Text> : null}
        {text2 ? <Text style={styles.toastMessage}>{text2}</Text> : null}
      </View>
    </View>
  ),
};

function RootLayoutNav() {
  const { isAuthenticated, isInitialized } = useAppSelector(
    (state: RootState) => state.auth,
  );
  const dispatch = useAppDispatch();
  const segments = useSegments();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    // Only dispatch if mounted to avoid early state updates
    if (isMounted && !isInitialized) {
      dispatch(loadUser());
    }
  }, [dispatch, isInitialized, isMounted]);

  useEffect(() => {
    if (!isInitialized || !isMounted) return;

    const inLogin = segments[0] === "login";
    const inRegister = segments[0] === "register";

    if (!isAuthenticated && !inLogin && !inRegister) {
      // If not authenticated and not on login or register page, redirect to login
      router.replace("/login");
    } else if (isAuthenticated && (inLogin || inRegister)) {
      // If authenticated and on login or register page, redirect to home
      router.replace("/(tabs)");
    }
  }, [isAuthenticated, isInitialized, segments, isMounted]);

  if (!isInitialized || !isMounted) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: Colors.light.background,
        }}
      >
        <ActivityIndicator size="large" color={Colors.light.primary} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <Provider store={store}>
      <RootLayoutNav />
      <Toast config={toastConfig} position="top" topOffset={60} />
    </Provider>
  );
}
