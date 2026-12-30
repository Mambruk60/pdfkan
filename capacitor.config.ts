import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.pdfkan",
  appName: "pdfkan",
  webDir: "dist",
  android: {
    allowMixedContent: false,
    app: {
      SystemBars: {
        insetsHandling: "css",
        initialViewportFitValueHint: "cover",
        style: "DEFAULT",
        hidden: false,
      },
    },
  },
};

export default config;
