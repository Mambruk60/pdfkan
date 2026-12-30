import { useEffect, useState } from "react";

/**
 * Hook to manage viewport height, safe area insets, and keyboard height
 * for responsive layouts on mobile devices.
 */
export function useViewport() {
  const [viewportHeight, setViewportHeight] = useState(() => {
    if (typeof window !== "undefined") {
      return window.visualViewport?.height ?? window.innerHeight;
    }
    return 0;
  });
  
  const [viewportWidth, setViewportWidth] = useState(() => {
    if (typeof window !== "undefined") {
      return window.visualViewport?.width ?? window.innerWidth;
    }
    return 0;
  });
  
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isLandscape, setIsLandscape] = useState(() => {
    if (typeof window !== "undefined") {
      return window.innerWidth > window.innerHeight;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const visualViewport = window.visualViewport;
    if (!visualViewport) return;

    const updateViewport = () => {
      const height = visualViewport.height;
      const width = visualViewport.width;
      const layoutViewportHeight = window.innerHeight;
      const layoutViewportWidth = window.innerWidth;
      
      // Calculate keyboard height
      const kbHeight = Math.max(0, layoutViewportHeight - height);
      setKeyboardHeight(kbHeight);
      setViewportHeight(height);
      setViewportWidth(width);
      setIsLandscape(layoutViewportWidth > layoutViewportWidth);
      
      // Update CSS custom properties
      document.documentElement.style.setProperty("--viewport-height", `${layoutViewportHeight}px`);
      document.documentElement.style.setProperty("--viewport-width", `${layoutViewportWidth}px`);
      document.documentElement.style.setProperty("--keyboard-height", `${kbHeight}px`);
    };

    // Initial update
    updateViewport();

    // Listen for visual viewport changes (keyboard open/close, zoom, etc.)
    visualViewport.addEventListener("resize", updateViewport);
    visualViewport.addEventListener("scroll", updateViewport);

    // Also listen for window resize (orientation changes, etc.)
    window.addEventListener("resize", updateViewport);
    window.addEventListener("orientationchange", updateViewport);

    // Initial call
    updateViewport();

    return () => {
      visualViewport.removeEventListener("resize", updateViewport);
      visualViewport.removeEventListener("scroll", updateViewport);
      window.removeEventListener("resize", updateViewport);
      window.removeEventListener("orientationchange", updateViewport);
    };
  }, []);

  return {
    viewportHeight,
    viewportWidth,
    keyboardHeight,
    isLandscape,
    isKeyboardOpen: keyboardHeight > 100, // Threshold to detect keyboard
  };
}

/**
 * Hook to notify native Android of theme changes
 */
export function useSystemBarTheme() {
  const notifyNative = (isDark: boolean) => {
    if (typeof window !== "undefined" && (window as any).AndroidBridge) {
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
    if (typeof window !== "undefined" && (window as any).AndroidBridge) {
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