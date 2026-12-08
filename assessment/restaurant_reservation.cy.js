function searchAustinRestaurants() {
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
    cy.intercept("GET", "https://restaurantdata.onrender.com/states", { body: ["Texas"] }).as("getStates");
    cy.intercept("GET", "https://restaurantdata.onrender.com/cities/Texas", { body: ["Austin"] }).as("getCities");
    cy.intercept("GET", "https://restaurantdata.onrender.com/restaurants?state=Texas&city=Austin", {
      fixture: "restaurants.json",
    }).as("getRestaurants");
  });

  it("verifies location filter components are visible", () => {
    cy.visit("/");
    cy.get("div#state").should("be.visible");
    cy.get("div#city").should("be.visible");
  });

  it("displays restaurant search results after selecting location", () => {
    cy.visit("/");
    searchAustinRestaurants();
    cy.get("h1").should("contain.text", "2 restaurants available in Austin");
  });

  it("shows reservation button on restaurant cards", () => {
    cy.visit("/");
    searchAustinRestaurants();
    cy.get(".restaurant-card").contains("button", "Book FREE Reservation").should("be.visible");
  });

  it("displays time slots and date options when booking a restaurant", () => {
    cy.visit("/");
    searchAustinRestaurants();
    cy.get(".restaurant-card").contains("button", "Book FREE Reservation").click();
    cy.get("p").contains("Today").should("be.visible");
    cy.get("p").contains("Morning").should("be.visible");
    cy.get("p").contains("Afternoon").should("be.visible");
    cy.get("p").contains("Evening").should("be.visible");
  });

  it("should render the My Bookings page with header correctly", () => {
    cy.visit("/my-bookings");
    cy.get("h1").should("contain.text", "My Bookings");
  });

  it("should maintain restaurant booking data in localStorage across page refreshes", () => {
    cy.visit("/");
    cy.window().then((win) => {
      win.localStorage.setItem("bookings", JSON.stringify([{
        restaurantName: "Austin Food Expo",
        rating: 4,
        address: "555 Main St, Austin, Texas",
        city: "Austin",
        state: "Texas",
        bookingDate: "2025-03-27T18:30:00.000Z",
        bookingTime: "10:00 AM",
        bookingEmail: "hello@gmail.com",
      }]));
    });

    cy.visit("/my-bookings");
    cy.get("h3").contains("Austin Food Expo").should("be.visible");
    cy.reload();
    cy.get("h3").contains("Austin Food Expo").should("be.visible");
  });
});
