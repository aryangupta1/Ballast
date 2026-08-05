"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False during SSR and the first client render, true after hydration.
 * All state in this app is client-side, so anything that reads it renders a
 * neutral frame first rather than mismatching the server output.
 */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
