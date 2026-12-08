import express from "express";
import cors from "cors";

const app = express();
const port = Number(process.env.PORT) || 5000;
const apiOrigin = "https://restaurantdata.onrender.com";

app.use(cors());
app.use(express.json());

app.get("/", (_request, response) => {
  response.json({
    message: "Restaurant Reservation API is running.",
    endpoints: ["/api/states", "/api/cities/:state", "/api/restaurants"],
  });
});

async function forward(path) {
  const response = await fetch(`${apiOrigin}${path}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(90000),
  });

  if (!response.ok) {
    const error = new Error(`Restaurant data service returned ${response.status}`);
    error.status = response.status;
    throw error;
  }

  return response.json();
}

app.get("/api/states", async (_request, response) => {
  try {
    response.json(await forward("/states"));
  } catch (error) {
    console.error("Could not load states:", error.message);
    response.status(error.status || 502).json({ message: "Could not load states. Please try again." });
  }
});

app.get("/api/cities/:state", async (request, response) => {
  try {
    response.json(await forward(`/cities/${encodeURIComponent(request.params.state)}`));
  } catch (error) {
    console.error("Could not load cities:", error.message);
    response.status(error.status || 502).json({ message: "Could not load cities. Please try again." });
  }
});

app.get("/api/restaurants", async (request, response) => {
  const { state, city } = request.query;
  if (typeof state !== "string" || typeof city !== "string" || !state.trim() || !city.trim()) {
    return response.status(400).json({ message: "Both state and city are required." });
  }

  const query = new URLSearchParams({ state, city });
  try {
    response.json(await forward(`/restaurants?${query.toString()}`));
  } catch (error) {
    console.error("Could not load restaurants:", error.message);
    response.status(error.status || 502).json({ message: "Could not load restaurants. Please try again." });
  }
});

app.listen(port, () => {
  console.log(`Restaurant API proxy listening on http://localhost:${port}`);
});
