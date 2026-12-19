import { defineConfig } from "vitest/config";

/**
 * Só existe para os testes das regras do Firestore. Os testes conversam com o
 * emulador local (ver tests/regras.test.ts), então nada aqui toca a nuvem.
 */
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // O emulador pode levar alguns segundos para responder no primeiro caso.
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
