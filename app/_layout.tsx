import { Stack } from "expo-router";
import { Provider } from "react-redux";
import { store, useAppDispatch, useAppSelector, RootState } from "../store";
import { useEffect, useState } from "react";
import { useRouter, useSegments } from "expo-router";
import { loadUser } from "@/store/authSlice";
import { View, ActivityIndicator } from "react-native";
import { Colors } from "@/constants/Colors";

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
    </Provider>
  );
}
