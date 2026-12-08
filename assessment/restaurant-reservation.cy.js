
const restaurant = {
  id: "restaurant-1",
  name: "The Cypress Table",
  address: "123 Market Street",
  city: "San Francisco",
  state: "California",
  rating: 4.7,
};

function chooseLocationAndSearch() {
  cy.get("#state .location-trigger").click();
  cy.get("#state-options [role=option]").contains("California").click();
  cy.get("#city .location-trigger").click();
  cy.get("#city-options [role=option]").contains("San Francisco").click();
  cy.get("#searchBtn").should("contain.text", "Search").click();
  cy.wait("@restaurants");
}

describe("Restaurant Reservation", () => {
  beforeEach(() => {
    cy.intercept("GET", "**/states", { body: { states: ["California"] } }).as("states");
    cy.intercept("GET", "**/cities/California", { body: { cities: ["San Francisco"] } }).as("cities");
    cy.intercept("GET", "**/restaurants*", { body: { restaurants: [restaurant] } }).as("restaurants");
  });

  it("verifies location filter components are visible", () => {
    cy.visit("/");
    cy.get("#state").should("be.visible");
    cy.get("#city").should("be.visible");
    cy.get("#searchBtn").should("be.visible").and("contain.text", "Search");
  });

  it("displays restaurant search results after selecting location", () => {
    cy.visit("/");
    chooseLocationAndSearch();
    cy.contains("h2", restaurant.name).should("be.visible");
  });

  it("shows reservation button on restaurant cards", () => {
    cy.visit("/");
    chooseLocationAndSearch();
    cy.get(".restaurant-card").contains("button", "Reserve").should("be.visible");
  });

  it("displays time slots and date options when booking a restaurant", () => {
    cy.visit("/");
    chooseLocationAndSearch();
    cy.get(".restaurant-card").contains("button", "Reserve").click();
    cy.get(".date-option").should("have.length", 7);
    cy.get(".time-option").should("be.visible").and("have.length.greaterThan", 0);
  });

  it("renders the My Bookings page with header correctly", () => {
    cy.visit("/my-bookings");
    cy.get("h1").should("contain.text", "My");
    cy.get("h1").should("contain.text", "Bookings");
  });

  it("maintains restaurant booking data in localStorage across page refreshes", () => {
    cy.visit("/");
    chooseLocationAndSearch();
    cy.get(".restaurant-card").contains("button", "Reserve").click();
    cy.get(".time-option").first().click();
    cy.get(".confirm-button").click();

    cy.location("pathname").should("eq", "/my-bookings");
    cy.get(".booking-details h3").should("have.text", restaurant.name);
    cy.reload();
    cy.get(".booking-details h3").should("have.text", restaurant.name);
    cy.window().its("localStorage").invoke("getItem", "gather-reservations").should("contain", restaurant.name);
  });
});
