import { Action, Dispatch, configureStore } from "@reduxjs/toolkit";
import pageReducer from "./slicePage";
import ceremonyReducer from "./sliceCeremony";

export const KEY_LOCALSTORAGE = "app-state-lifting";

function removeNonSerializable(obj: any) {
  let newObj = null;
  if (Array.isArray(obj)) {
    newObj = [...obj];
    for (let i = 0; i < obj.length; i++) {
      newObj[i] = removeNonSerializable(obj[i]);
    }
  } else if (obj && typeof obj === "object") {
    newObj = { ...obj };
    for (const key in obj) {
      newObj[key] = removeNonSerializable(obj[key]);
    }
  } else {
    try {
      JSON.stringify(obj);
      return obj;
    } catch (error) {
      return null;
    }
  }
  return newObj;
}

const localStorageMiddleware = ({ getState }: { getState: () => any }) => {
  return (next: Dispatch) => (action: Action) => {
    const result = next(action);
    let state = { ...getState() };
    state = removeNonSerializable(state);
    localStorage.setItem(KEY_LOCALSTORAGE, JSON.stringify(state));
    return result;
  };
};

const reHydrateStore = (): any => {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY_LOCALSTORAGE) || "{}");
    if (!parsed || typeof parsed !== "object") {
      return undefined;
    }
    const preloaded: { page?: any; ceremony?: any } = {};
    if (parsed.page && typeof parsed.page === "object") {
      preloaded.page = {
        navItems: Array.isArray(parsed.page.navItems) ? parsed.page.navItems : [],
        title: typeof parsed.page.title === "string" ? parsed.page.title : "",
        modal: parsed.page.modal ?? { show: false },
      };
    }
    if (
      parsed.ceremony &&
      typeof parsed.ceremony === "object" &&
      Array.isArray(parsed.ceremony.ceremonies) &&
      Array.isArray(parsed.ceremony.activeSessions)
    ) {
      preloaded.ceremony = parsed.ceremony;
    }
    return preloaded;
  } catch (error) {
    return undefined;
  }
};

export const store = configureStore({
  reducer: {
    page: pageReducer,
    ceremony: ceremonyReducer,
  },
  preloadedState: reHydrateStore(),
  middleware: (getDefaultMiddleware: any) =>
    getDefaultMiddleware({ serializableCheck: false }).concat(localStorageMiddleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
