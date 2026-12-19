import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Cloudflare Workers build (npm run cf:build / cf:deploy). No incremental cache yet:
// almost every screen is dynamic (signed-in user), see next.config.ts.
export default defineCloudflareConfig({});
