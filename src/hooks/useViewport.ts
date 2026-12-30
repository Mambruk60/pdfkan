import { useEffect, useRef, useState } from "react";

type ViewportState = {
  viewportHeight: number;
  viewportWidth: number;
  keyboardHeight: number;
  isLandscape: boolean;
  isKeyboardOpen: boolean;
};

function readViewport(): ViewportState {
  if (typeof window === "undefined") {
    return { viewportHeight: 0, viewportWidth: 0, keyboardHeight: 0, isLandscape: false, isKeyboardOpen: false };
  }
  const vv = window.visualViewport;
  const layoutHeight = window.innerHeight;
  const layoutWidth = window.innerWidth;
  const visibleHeight = vv?.height ?? layoutHeight;
  const keyboardHeight = Math.max(0, Math.round(layoutHeight - visibleHeight));
  return {
    viewportHeight: Math.round(visibleHeight),
    viewportWidth: Math.round(vv?.width ?? layoutWidth),
    keyboardHeight,
    isLandscape: layoutWidth > layoutHeight,
    isKeyboardOpen: keyboardHeight > 100,
  };
}

/**
 * Keeps viewport + keyboard CSS custom properties in sync for responsive layouts.
 * Safe-area variables are supplied by env(safe-area-inset-*) in CSS and, on
 * Android, overridden by Capacitor's SystemBars plugin with native insets.
 */
export function useViewport() {
  const [state, setState] = useState<ViewportState>(readViewport);
  const latest = useRef(state);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const apply = () => {
      const next = readViewport();
      const root = document.documentElement.style;
      root.setProperty("--viewport-height", `${window.innerHeight}px`);
      root.setProperty("--viewport-width", `${window.innerWidth}px`);
      root.setProperty("--keyboard-height", `${next.keyboardHeight}px`);

      const prev = latest.current;
      if (
        prev.viewportHeight !== next.viewportHeight ||
        prev.viewportWidth !== next.viewportWidth ||
        prev.keyboardHeight !== next.keyboardHeight ||
        prev.isLandscape !== next.isLandscape
      ) {
        latest.current = next;
        setState(next);
      }
    };

    apply();

    const vv = window.visualViewport;
    vv?.addEventListener("resize", apply);
    window.addEventListener("resize", apply);
    window.addEventListener("orientationchange", apply);

    return () => {
      vv?.removeEventListener("resize", apply);
      window.removeEventListener("resize", apply);
      window.removeEventListener("orientationchange", apply);
    };
  }, []);

  return state;
}

/**
 * Hook to notify native Android of theme changes (legacy bridge; the Shell
 * uses Capacitor's SystemBars plugin directly).
 */
export function useSystemBarTheme() {
  const notifyNative = (isDark: boolean) => {
    if (typeof window !== "undefined" && (window as any).AndroidBridge?.setSystemBarTheme) {
      try {
        (window as any).AndroidBridge.setSystemBarTheme(isDark);
      } catch {
        // Ignore if bridge not available
      }
    }
  };

  return notifyNative;
}

/**
 * Hook to get device info from native Android
 */
export function useDeviceInfo() {
  const [deviceInfo, setDeviceInfo] = useState<{
    width: number;
    height: number;
    density: number;
    densityDpi: number;
    orientation: number;
  } | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && (window as any).AndroidBridge?.getDeviceInfo) {
      try {
        const infoStr = (window as any).AndroidBridge.getDeviceInfo();
        const info = JSON.parse(infoStr);
        setDeviceInfo(info);
      } catch {
        // Ignore if bridge not available
      }
    }
  }, []);

  return deviceInfo;
}
