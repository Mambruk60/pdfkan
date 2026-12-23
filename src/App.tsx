import { useEffect, useState } from "react";
import { Header } from "./components/Header";
import { ActivityPanel } from "./components/ActivityPanel";
import { ToastProvider } from "./components/Toast";
import { SettingsProvider, useSettings } from "./lib/settings";
import { useHashRoute } from "./lib/router";
import { toolForRoute } from "./tools/registry";
import { HomePage } from "./pages/HomePage";
import { SettingsPage } from "./pages/SettingsPage";
import { AboutPage } from "./pages/AboutPage";
import { ThanksPage } from "./pages/ThanksPage";
import { WelcomePage } from "./pages/WelcomePage";
import { wipeOldHistory } from "./lib/history";
import { EmptyState } from "./components/ui";

function Shell() {
  const route = useHashRoute();
  const [activityOpen, setActivityOpen] = useState(false);
  const { settings } = useSettings();
  const tool = toolForRoute(route);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  useEffect(() => {
    if (settings.autoWipeHistory) void wipeOldHistory();
  }, [settings.autoWipeHistory]);

  const Page = tool?.component;

  return (
    <>
      <div className="flex min-h-dvh flex-col">
        <Header
          route={route}
          activityOpen={activityOpen}
          onToggleActivity={() => setActivityOpen((o) => !o)}
        />
        <main className="flex-1">
          {Page ? (
            <Page />
          ) : route === "/" ? (
            <HomePage />
          ) : route === "/settings" ? (
            <SettingsPage />
          ) : route === "/about" ? (
            <AboutPage />
          ) : route === "/thanks" ? (
            <ThanksPage />
          ) : route === "/welcome" ? (
            <WelcomePage />
          ) : (
            <div className="mx-auto max-w-xl px-4 py-12">
              <EmptyState
                title="Page not found."
                body={`Nothing lives at ${route}.`}
                action={
                  <a href="#/" className="text-sm text-accent-strong hover:underline">
                    Go home
                  </a>
                }
              />
            </div>
          )}
        </main>
      </div>
      <ActivityPanel open={activityOpen} onClose={() => setActivityOpen(false)} />
    </>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </SettingsProvider>
  );
}
