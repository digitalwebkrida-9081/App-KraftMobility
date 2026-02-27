import api from "./api";

export interface Rating {
  _id?: string;
  id?: string;
  ticketId: string;
  rating: number;
  feedback?: string;
  createdAt: string;
}

export const ratingService = {
  createRating: async (ticketId: string, rating: number, feedback: string) => {
    try {
      const response = await api.post("/ratings", {
        ticketId,
        rating,
        feedback,
      });
      return response.data;
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Failed to submit rating");
    }
  },

  getRatingByTicketId: async (ticketId: string) => {
    try {
      const response = await api.get(`/ratings/ticket/${ticketId}`);
      return response.data;
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Failed to fetch rating");
    }
  },

  getRatingsByOperator: async (operatorId: string) => {
    try {
      const response = await api.get(`/ratings/operator/${operatorId}`);
      return response.data;
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Failed to fetch operator ratings");
    }
  },

  checkRatedTicketsBatch: async (ticketIds: string[]) => {
    try {
      const response = await api.post("/ratings/check-batch", { ticketIds });
      return response.data;
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Failed to check batch ratings");
    }
  },

  getAllRatings: async () => {
    try {
      const response = await api.get("/ratings");
      return response.data;
    } catch (error: any) {
      throw error.response
        ? error.response.data
        : new Error("Failed to fetch all ratings");
    }
  },
};
