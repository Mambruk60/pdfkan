import { useEffect, useState } from "react";

/** Hash routes: #/merge -> "/merge". Keeps the app statically hostable. */
export function useHashRoute(): string {
  const [route, setRoute] = useState(() => normalize(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(normalize(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

function normalize(hash: string): string {
  const path = hash.replace(/^#/, "");
  if (!path || path === "/") return "/";
  return path.startsWith("/") ? path : "/" + path;
}

export function navigate(to: string): void {
  window.location.hash = to;
}
