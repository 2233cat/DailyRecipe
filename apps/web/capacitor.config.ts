import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.cookcook.app",
  appName: "CookCook",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
};

export default config;
