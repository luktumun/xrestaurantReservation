# X Restaurant Reservation

A responsive restaurant discovery and reservation app for the United States.

## Run locally

1. Install Node.js 18 or newer.
2. From this folder, run `npm install`, `npm install --prefix backend`, and `npm install --prefix frontend`.
3. Run `npm run dev`. The API proxy starts on port 5000 and the React app on port 5173.

Bookings are stored in the browser's localStorage. The backend proxies the supplied restaurant data API so the browser uses one local API origin.

## Configuration

Set `PORT` to change the backend port. Set `VITE_API_BASE_URL` in `frontend/.env` if the API proxy is hosted elsewhere (default: `http://localhost:5000/api`).
