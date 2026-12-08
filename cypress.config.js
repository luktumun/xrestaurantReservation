import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    baseUrl: "http://127.0.0.1:5173",
    fixturesFolder: "assessment/fixtures",
    supportFile: false,
    specPattern: "assessment/**/*.cy.js",
  },
});
