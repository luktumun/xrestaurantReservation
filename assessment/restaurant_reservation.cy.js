function selectLocationAndSearch() {
  cy.wait("@getStates");
  cy.get("#state").click();
  cy.contains("#state-options [role=option]", "Texas").click();

  cy.wait("@getCities");
  cy.get("#city").click();
  cy.contains("#city-options [role=option]", "Austin").click();

  cy.get("#searchBtn").should("contain.text", "Search").click();
  cy.wait("@getRestaurants");
}

describe("Restaurant Reservation", () => {
  beforeEach(() => {
    cy.intercept("GET", "**/api/states", { body: { states: ["Texas"] } }).as("getStates");
    cy.intercept("GET", "**/api/cities/Texas", { body: { cities: ["Austin"] } }).as("getCities");
    cy.intercept("GET", "**/api/restaurants*", { fixture: "restaurants.json" }).as("getRestaurants");
  });

  it("verifies location filter components are visible", () => {
    cy.visit("/");
    cy.get("div#state").should("be.visible");
    cy.get("div#city").should("be.visible");
  });

  it("displays restaurant search results after selecting location", () => {
    cy.visit("/");
    selectLocationAndSearch();
    cy.get("h1").should("contain.text", "Tables in Austin");
    cy.get(".results-total").should("contain.text", "2 places found");
    cy.contains(".restaurant-card h2", "Austin Food Expo").should("be.visible");
  });

  it("shows reservation button on restaurant cards", () => {
    cy.visit("/");
    selectLocationAndSearch();
    cy.get(".restaurant-card").contains("button", "Reserve").should("be.visible");
  });

  it("displays time slots and date options when booking a restaurant", () => {
    cy.visit("/");
    selectLocationAndSearch();
    cy.get(".restaurant-card").contains("button", "Reserve").click();
    cy.get(".date-option").should("have.length", 7);
    cy.contains(".modal-label", "Available times").should("be.visible");
    cy.get(".time-option").should("be.visible").and("have.length.greaterThan", 0);
  });

  it("should render the My Bookings page with header correctly", () => {
    cy.visit("/my-bookings");
    cy.get("h1").should("contain.text", "My").and("contain.text", "Bookings");
  });

  it("should maintain restaurant booking data in localStorage across page refreshes", () => {
    cy.visit("/");
    selectLocationAndSearch();
    cy.get(".restaurant-card").contains("button", "Reserve").click();
    cy.get(".time-option").first().click();
    cy.get(".confirm-button").click();

    cy.get(".booking-details h3").should("contain.text", "Austin Food Expo");
    cy.reload();
    cy.get(".booking-details h3").should("contain.text", "Austin Food Expo");
    cy.window().its("localStorage").invoke("getItem", "gather-reservations")
      .should("contain", "Austin Food Expo");
  });
});
