declare namespace Cloudflare {
  interface Env extends CoreEnv {
    TEST_MIGRATIONS: import("@cloudflare/vitest-plugin").D1Migration[];
  }
}
type CoreEnv = import("../src/core").Env;
