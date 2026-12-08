import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    baseUrl: process.env.CYPRESS_BASE_URL || "http://127.0.0.1:5173",
    fixturesFolder: "assessment/fixtures",
    supportFile: false,
    specPattern: ["assessment/**/*.cy.js", "cypress/e2e/**/*.cy.js"],

  },
});
