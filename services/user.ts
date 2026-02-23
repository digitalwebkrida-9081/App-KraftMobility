import api from "./api";

export interface User {
  id: string;
  username: string;
  email: string;
  role: "Admin" | "Operator" | "HR" | "End-User";
  isApproved?: boolean;
  createdAt?: string;
}

export const userService = {
  /**
   * Get all users
   */
  getAllUsers: async (): Promise<User[]> => {
    try {
      const response = await api.get("/users");
      return response.data;
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Failed to fetch users");
    }
  },

  /**
   * Get all operators (users with Operator role)
   */
  getOperators: async (): Promise<User[]> => {
    try {
      const response = await api.get("/users");
      const users: User[] = response.data;
      // Filter only operators
      return users.filter((user) => user.role === "Operator");
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Failed to fetch operators");
    }
  },

  /**
   * Get user by ID
   */
  getUserById: async (id: string): Promise<User> => {
    try {
      const response = await api.get(`/users/${id}`);
      return response.data;
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Failed to fetch user");
    }
  },
};
