import api from "./api";

export interface Note {
  content: string;
  author: string;
  timestamp: string;
}

export interface Ticket {
  id: string; // Changed from _id to match backend transform
  ticketId: string;
  name: string;
  service: string;
  phoneNumber: string;
  countryCode: string;
  description: string;
  status: "Pending" | "In Progress" | "Completed" | "Rejected";
  createdAt: string;
  updatedAt: string;
  assignedTo?: string;
  assignedToName?: string;
  image?: string;
  notes?: Note[];
  expiresAt?: string;
  userEmail?: string;
  userId?: string;
  userDetails?: {
    lastLogin?: string;
    phoneNumber?: string;
    location?: string;
    propertyAddress?: string;
  };
}

export interface CreateTicketData {
  service: string;
  description: string;
  image?: {
    uri: string;
    type: string;
    name: string;
  };
}

export const ticketService = {
  getAllTickets: async () => {
    try {
      const response = await api.get("/tickets");
      return response.data;
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Failed to fetch tickets");
    }
  },

  getTicketStats: async () => {
    try {
      // Assuming backend has this endpoint, otherwise calculating from getAllTickets
      const response = await api.get("/tickets");
      const tickets: Ticket[] = response.data;

      const stats = {
        total: tickets.length,
        pending: tickets.filter((t) => t.status === "Pending").length,
        inProgress: tickets.filter((t) => t.status === "In Progress").length,
        completed: tickets.filter((t) => t.status === "Completed").length,
      };
      return stats;
    } catch (error) {
      throw new Error("Failed to fetch stats");
    }
  },

  getTicketById: async (id: string) => {
    try {
      const response = await api.get(`/tickets/${id}`);
      return response.data;
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Failed to fetch ticket");
    }
  },

  createTicket: async (data: CreateTicketData) => {
    try {
      const formData = new FormData();
      formData.append("service", data.service);
      formData.append("description", data.description);

      if (data.image) {
        formData.append("image", data.image as any);
      }

      const response = await api.post("/tickets", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data;
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Failed to create ticket");
    }
  },

  updateTicket: async (
    id: string,
    updates: {
      service?: string;
      description?: string;
      status?: Ticket["status"];
      image?: any;
    },
  ) => {
    try {
      const formData = new FormData();
      if (updates.service) formData.append("service", updates.service);
      if (updates.description)
        formData.append("description", updates.description);
      if (updates.status) formData.append("status", updates.status);
      if (updates.image) formData.append("image", updates.image);

      const response = await api.put(`/tickets/${id}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data;
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Failed to update ticket");
    }
  },

  deleteTicket: async (id: string) => {
    try {
      const response = await api.delete(`/tickets/${id}`);
      return response.data;
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Failed to delete ticket");
    }
  },

  addNote: async (id: string, note: string) => {
    try {
      const response = await api.post(`/tickets/${id}/notes`, { note });
      return response.data;
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Failed to add note");
    }
  },

  assignTicket: async (
    id: string,
    operatorId: string,
    operatorName: string,
  ) => {
    try {
      const response = await api.post(`/tickets/${id}/assign`, {
        operatorId,
        operatorName,
      });
      return response.data;
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Failed to assign ticket");
    }
  },

  extendTicket: async (id: string, days: number) => {
    try {
      const response = await api.post(`/tickets/${id}/extend`, { days });
      return response.data;
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Failed to extend ticket");
    }
  },
};
