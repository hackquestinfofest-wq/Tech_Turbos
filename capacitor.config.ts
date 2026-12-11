import type { CapacitorConfig } from "@capacitor/cli";

// Native wrappers load the static export from ./out.
// Add platforms with: npx cap add android / npx cap add ios
const config: CapacitorConfig = {
  appId: "in.saarthilink.app",
  appName: "SaarthiLink",
  webDir: "out",
  // The simulation hub runs on a laptop over plain http on the same Wi-Fi (DECISIONS #67).
  android: { allowMixedContent: true },
};

export default config;
