import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { ticketService, Ticket, CreateTicketData } from "../services/ticket";

interface TicketState {
  items: Ticket[];
  stats: {
    total: number;
    pending: number;
    inProgress: number;
    completed: number;
  };
  loading: boolean;
  error: string | null;
  selectedTicket: Ticket | null;
  creating: boolean;
  deleting: boolean;
  updating: boolean;
}

const initialState: TicketState = {
  items: [],
  stats: {
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  },
  loading: false,
  error: null,
  selectedTicket: null,
  creating: false,
  deleting: false,
  updating: false,
};

export const fetchTickets = createAsyncThunk(
  "tickets/fetchAll",
  async (_, { rejectWithValue }) => {
    try {
      const data = await ticketService.getAllTickets();
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to fetch tickets");
    }
  },
);

export const fetchTicketStats = createAsyncThunk(
  "tickets/fetchStats",
  async (_, { rejectWithValue }) => {
    try {
      const stats = await ticketService.getTicketStats();
      return stats;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  },
);

export const fetchTicketDetails = createAsyncThunk(
  "tickets/fetchDetails",
  async (id: string, { rejectWithValue }) => {
    try {
      const data = await ticketService.getTicketById(id);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to fetch ticket details");
    }
  },
);

export const createTicket = createAsyncThunk(
  "tickets/create",
  async (data: CreateTicketData, { rejectWithValue }) => {
    try {
      const ticket = await ticketService.createTicket(data);
      return ticket;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to create ticket");
    }
  },
);

export const updateTicketStatus = createAsyncThunk(
  "tickets/updateStatus",
  async (
    { id, status }: { id: string; status: Ticket["status"] },
    { rejectWithValue },
  ) => {
    try {
      const data = await ticketService.updateTicket(id, { status });
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to update ticket status");
    }
  },
);

export const updateTicket = createAsyncThunk(
  "tickets/update",
  async (
    {
      id,
      updates,
    }: {
      id: string;
      updates: { service?: string; description?: string; image?: any };
    },
    { rejectWithValue },
  ) => {
    try {
      const data = await ticketService.updateTicket(id, updates);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to update ticket");
    }
  },
);

export const deleteTicket = createAsyncThunk(
  "tickets/delete",
  async (id: string, { rejectWithValue }) => {
    try {
      await ticketService.deleteTicket(id);
      return id;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to delete ticket");
    }
  },
);

export const addNoteToTicket = createAsyncThunk(
  "tickets/addNote",
  async ({ id, note }: { id: string; note: string }, { rejectWithValue }) => {
    try {
      const data = await ticketService.addNote(id, note);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to add note");
    }
  },
);

export const assignTicket = createAsyncThunk(
  "tickets/assign",
  async (
    {
      id,
      operatorId,
      operatorName,
    }: { id: string; operatorId: string; operatorName: string },
    { rejectWithValue },
  ) => {
    try {
      const data = await ticketService.assignTicket(
        id,
        operatorId,
        operatorName,
      );
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to assign ticket");
    }
  },
);

export const extendTicket = createAsyncThunk(
  "tickets/extend",
  async ({ id, days }: { id: string; days: number }, { rejectWithValue }) => {
    try {
      const data = await ticketService.extendTicket(id, days);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to extend ticket");
    }
  },
);

const ticketSlice = createSlice({
  name: "tickets",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Tickets
      .addCase(fetchTickets.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        fetchTickets.fulfilled,
        (state, action: PayloadAction<Ticket[]>) => {
          state.loading = false;
          state.items = action.payload;
        },
      )
      .addCase(fetchTickets.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Stats
      .addCase(fetchTicketStats.fulfilled, (state, action) => {
        state.stats = action.payload;
      })
      // Ticket Details
      .addCase(fetchTicketDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.selectedTicket = null;
      })
      .addCase(
        fetchTicketDetails.fulfilled,
        (state, action: PayloadAction<Ticket>) => {
          state.loading = false;
          state.selectedTicket = action.payload;
        },
      )
      .addCase(fetchTicketDetails.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Create Ticket
      .addCase(createTicket.pending, (state) => {
        state.creating = true;
        state.error = null;
      })
      .addCase(createTicket.fulfilled, (state, action) => {
        state.creating = false;
        state.items.unshift(action.payload);
      })
      .addCase(createTicket.rejected, (state, action) => {
        state.creating = false;
        state.error = action.payload as string;
      })
      // Update Status
      .addCase(updateTicketStatus.pending, (state) => {
        state.updating = true;
      })
      .addCase(updateTicketStatus.fulfilled, (state, action) => {
        state.updating = false;
        if (
          state.selectedTicket &&
          state.selectedTicket.id === action.payload.id
        ) {
          state.selectedTicket = action.payload;
        }
        // Update item in list
        const index = state.items.findIndex((t) => t.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(updateTicketStatus.rejected, (state, action) => {
        state.updating = false;
        state.error = action.payload as string;
      })
      // Update Ticket
      .addCase(updateTicket.pending, (state) => {
        state.updating = true;
      })
      .addCase(updateTicket.fulfilled, (state, action) => {
        state.updating = false;
        if (
          state.selectedTicket &&
          state.selectedTicket.id === action.payload.id
        ) {
          state.selectedTicket = action.payload;
        }
        const index = state.items.findIndex((t) => t.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(updateTicket.rejected, (state, action) => {
        state.updating = false;
        state.error = action.payload as string;
      })
      // Delete Ticket
      .addCase(deleteTicket.pending, (state) => {
        state.deleting = true;
      })
      .addCase(deleteTicket.fulfilled, (state, action) => {
        state.deleting = false;
        state.items = state.items.filter((t) => t.id !== action.payload);
        if (state.selectedTicket?.id === action.payload) {
          state.selectedTicket = null;
        }
      })
      .addCase(deleteTicket.rejected, (state, action) => {
        state.deleting = false;
        state.error = action.payload as string;
      })
      // Add Note
      .addCase(addNoteToTicket.fulfilled, (state, action) => {
        if (
          state.selectedTicket &&
          state.selectedTicket.id === action.payload.id
        ) {
          state.selectedTicket = action.payload;
        }
        const index = state.items.findIndex((t) => t.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      // Assign Ticket
      .addCase(assignTicket.fulfilled, (state, action) => {
        if (
          state.selectedTicket &&
          state.selectedTicket.id === action.payload.id
        ) {
          state.selectedTicket = action.payload;
        }
        const index = state.items.findIndex((t) => t.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      // Extend Ticket
      .addCase(extendTicket.fulfilled, (state, action) => {
        if (
          state.selectedTicket &&
          state.selectedTicket.id === action.payload.id
        ) {
          state.selectedTicket = action.payload;
        }
        const index = state.items.findIndex((t) => t.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      });
  },
});

export const { clearError } = ticketSlice.actions;
export default ticketSlice.reducer;
