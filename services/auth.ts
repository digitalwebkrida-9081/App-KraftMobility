import api from "./api";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  phoneNumber: string;
  location: string;
  propertyAddress: string;
}

export const authService = {
  login: async (email: string, password: string) => {
    try {
      const response = await api.post("/login", { email, password });

      const data = response.data;
      if (data.token) {
        await AsyncStorage.setItem("token", data.token);
        await AsyncStorage.setItem("user", JSON.stringify(data.user)); // Store full user object
        if (data.permissions) {
          await AsyncStorage.setItem(
            "permissions",
            JSON.stringify(data.permissions),
          );
        }
      }
      return data;
    } catch (error: any) {
      throw error.response ? error.response.data : new Error("Login failed");
    }
  },

  logout: async () => {
    await AsyncStorage.removeItem("token");
    await AsyncStorage.removeItem("user");
    await AsyncStorage.removeItem("permissions");
  },

  getCurrentUser: async () => {
    const userStr = await AsyncStorage.getItem("user");
    if (userStr) {
      return JSON.parse(userStr);
    }
    return null;
  },

  getToken: async () => {
    return await AsyncStorage.getItem("token");
  },

  // Add other methods as needed (register, etc.) based on requirements
  register: async (userData: RegisterData) => {
    try {
      const response = await api.post("/auth/signup", userData);
      return response.data;
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Registration failed");
    }
  },
};
