declare namespace Cloudflare {
  interface Env extends CoreEnv {
    TEST_MIGRATIONS: import("@cloudflare/vitest-plugin").D1Migration[];
    /** public/sw.js as "npm run sw" would write it now. */
    TEST_SW: string;
  }
}
type CoreEnv = import("../src/core").Env;
