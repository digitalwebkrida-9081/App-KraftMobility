import { configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector, TypedUseSelectorHook } from "react-redux";
import authReducer from "./authSlice";

import ticketReducer from "./ticketSlice";

// Initial simple slice or reducer, just to get store working
const initialState = {
  theme: "light",
};

const themeReducer = (state = initialState, action: any) => {
  if (action.type === "SET_THEME") {
    return { ...state, theme: action.payload };
  }
  return state;
};

export const store = configureStore({
  reducer: {
    app: themeReducer,
    auth: authReducer,
    tickets: ticketReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
