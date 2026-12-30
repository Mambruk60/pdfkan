import { useEffect } from "react";
import { Shell } from "./components/Shell";
import { ToastProvider } from "./components/Toast";
import { SettingsProvider, useSettings } from "./lib/settings";
import { useHashRoute } from "./lib/router";
import { toolForRoute } from "./tools/registry";
import { HomePage } from "./pages/HomePage";
import { SettingsPage } from "./pages/SettingsPage";
import { AboutPage } from "./pages/AboutPage";
import { ThanksPage } from "./pages/ThanksPage";
import { WelcomePage } from "./pages/WelcomePage";
import { PrivacyPage } from "./pages/PrivacyPage";
import { TermsPage } from "./pages/TermsPage";
import { ActivityPage } from "./pages/ActivityPage";
import { LibraryPage } from "./pages/LibraryPage";
import { WorkspacePage } from "./pages/WorkspacePage";
import { CreatePage } from "./pages/CreatePage";
import { BatchPage } from "./pages/BatchPage";
import { wipeOldHistory } from "./lib/history";
import { EmptyState } from "./components/ui";
import { useViewport } from "./hooks/useViewport";

function Router() {
  const route = useHashRoute();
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
    <Shell route={route}>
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
      ) : route === "/privacy" ? (
        <PrivacyPage />
      ) : route === "/terms" ? (
        <TermsPage />
      ) : route === "/activity" ? (
        <ActivityPage />
      ) : route === "/library" ? (
        <LibraryPage />
      ) : route === "/workspace" ? (
        <WorkspacePage />
      ) : route === "/create" ? (
        <CreatePage />
      ) : route === "/batch" ? (
        <BatchPage />
      ) : (
        <div className="mx-auto max-w-xl px-4 py-12">
          <EmptyState
            title="Halaman tidak ditemukan."
            body={`Tidak ada apa pun di ${route}.`}
            action={
              <a href="#/" className="text-sm text-accent-strong hover:underline">
                Kembali ke beranda
              </a>
            }
          />
        </div>
      )}
    </Shell>
  );
}

function AppInner() {
  // Initialize viewport handling for responsive layouts
  useViewport();
  
  return (
    <SettingsProvider>
      <ToastProvider>
        <Router />
      </ToastProvider>
    </SettingsProvider>
  );
}

export default function App() {
  return <AppInner />;
}
