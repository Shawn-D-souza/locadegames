import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
};

/** The screen's height now, following a turned phone or a resized window. */
export const useScreenHeight = () => useSyncExternalStore(subscribe, () => window.innerHeight);
