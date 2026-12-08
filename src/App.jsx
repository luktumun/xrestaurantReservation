import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, CalendarDays, Check, ChevronDown, Clock3, MapPin, Menu, Search, Star, Users, X } from "lucide-react";
import { Navigation, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "https://restaurantdata.onrender.com";
const BOOKING_KEY = "gather-reservations";
const TIMES = ["11:30 AM", "12:00 PM", "12:30 PM", "1:00 PM", "5:30 PM", "6:00 PM", "6:30 PM", "7:00 PM", "7:30 PM", "8:00 PM"];
const TIME_PERIODS = [
  { label: "Morning", times: ["11:30 AM"] },
  { label: "Afternoon", times: ["12:00 PM", "12:30 PM", "1:00 PM"] },
  { label: "Evening", times: ["5:30 PM", "6:00 PM", "6:30 PM", "7:00 PM", "7:30 PM", "8:00 PM"] },
];
const PHOTOS = [
  "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1100&q=85",
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1100&q=85",
  "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1100&q=85",
  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1100&q=85",
];

function readBookings() {
  try {
    const current = JSON.parse(localStorage.getItem(BOOKING_KEY) || "null");
    const legacy = JSON.parse(localStorage.getItem("bookings") || "null");
    const stored = Array.isArray(current) && current.length
      ? current
      : Array.isArray(legacy)
        ? legacy
        : [];
    return Array.isArray(stored) ? stored.map(normalizeBooking).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function asList(value) {
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object") {
    for (const key of ["states", "cities", "restaurants", "data", "results", "value"]) {
      if (Array.isArray(value[key])) return value[key];
    }
  }
  return [];
}

function pick(item, keys) {
  for (const key of keys) {
    const value = item?.[key];
    if (typeof value === "string" || typeof value === "number") return String(value);
  }
  return "";
}

function normalizeRestaurant(item, index) {
  const address = pick(item, ["address", "Address", "street", "StreetAddress", "location"]);
  const rating = Number(pick(item, ["overallRating", "Overall Rating", "overall_rating", "rating", "Rating", "stars"]));
  return {
    id: String(item?.id ?? item?._id ?? `${pick(item, ["name", "Name", "restaurantName", "Restaurant Name"])}-${index}`),
    name: pick(item, ["name", "Name", "restaurantName", "Restaurant Name", "restaurant_name"]) || "Neighborhood restaurant",
    address,
    city: pick(item, ["city", "City"]),
    state: pick(item, ["state", "State"]),
    rating: Number.isFinite(rating) ? rating : 0,
  };
}

function normalizeBooking(item, index) {
  if (!item || typeof item !== "object") return null;
  const restaurant = item.restaurant && typeof item.restaurant === "object" ? item.restaurant : null;
  const restaurantName = restaurant?.name || pick(item, ["restaurantName", "name"]);
  if (!restaurantName) return null;
  const bookingDate = pick(item, ["date", "bookingDate", "reservationDate"]);
  const restaurantId = String(restaurant?.id ?? item.restaurantId ?? `legacy-${index}`);

  return {
    ...item,
    id: String(item.id ?? `booking-${index}-${restaurantId}`),
    date: bookingDate.slice(0, 10),
    time: pick(item, ["time", "bookingTime", "reservationTime"]),
    guests: Number(item.guests ?? item.partySize ?? item.bookingGuests) || 2,
    restaurant: restaurant || {
      id: restaurantId,
      name: restaurantName,
      rating: Number(item.rating) || 0,
      address: pick(item, ["address"]),
      city: pick(item, ["city"]),
      state: pick(item, ["state"]),
    },
  };
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function App() {
  const [page, setPage] = useState(() => window.location.pathname === "/my-bookings" ? "bookings" : "home");
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [stateOpen, setStateOpen] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const [restaurants, setRestaurants] = useState([]);
  const [loadingStates, setLoadingStates] = useState(true);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loadingRestaurants, setLoadingRestaurants] = useState(false);
  const [error, setError] = useState("");
  const [bookings, setBookings] = useState(readBookings);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/states`)
      .then(async (response) => {
        if (!response.ok) throw new Error("We couldn't load states. Please try again.");
        return response.json();
      })
      .then((data) => {
        if (active) setStates(asList(data).map((item) => typeof item === "string" ? item : pick(item, ["state", "name", "State"])).filter(Boolean));
      })
      .catch((fetchError) => { if (active) setError(fetchError.message); })
      .finally(() => { if (active) setLoadingStates(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!state) {
      setCities([]);
      setCity("");
      return;
    }
    let active = true;
    setLoadingCities(true);
    setCity("");
    setError("");
    fetch(`${API_BASE}/cities/${encodeURIComponent(state)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("We couldn't load cities for this state.");
        return response.json();
      })
      .then((data) => {
        if (active) setCities(asList(data).map((item) => typeof item === "string" ? item : pick(item, ["city", "name", "City"])).filter(Boolean));
      })
      .catch((fetchError) => { if (active) setError(fetchError.message); })
      .finally(() => { if (active) setLoadingCities(false); });
    return () => { active = false; };
  }, [state]);

  useEffect(() => {
    localStorage.setItem(BOOKING_KEY, JSON.stringify(bookings));
    localStorage.setItem("bookings", JSON.stringify(bookings));
  }, [bookings]);

  useEffect(() => {
    function syncPageWithLocation() {
      setPage(window.location.pathname === "/my-bookings" ? "bookings" : "home");
    }
    window.addEventListener("popstate", syncPageWithLocation);
    return () => window.removeEventListener("popstate", syncPageWithLocation);
  }, []);

  const dates = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + index);
    return date;
  }), []);

  async function searchRestaurants(event) {
    event.preventDefault();
    if (!state || !city) {
      setError("Choose a state and city to find restaurants.");
      return;
    }
    setError("");
    setLoadingRestaurants(true);
    setPage("results");
    try {
      const query = new URLSearchParams({ state, city });
      const response = await fetch(`${API_BASE}/restaurants?${query}`);
      if (!response.ok) throw new Error("We couldn't find restaurants right now. Please try again.");
      const data = await response.json();
      setRestaurants(asList(data).map(normalizeRestaurant));
    } catch (fetchError) {
      setError(fetchError.message);
      setRestaurants([]);
    } finally {
      setLoadingRestaurants(false);
    }
  }

  function navigate(nextPage) {
    setPage(nextPage);
    const path = nextPage === "bookings" ? "/my-bookings" : "/";
    if (window.location.pathname !== path) window.history.pushState({}, "", path);
    setMobileMenu(false);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function saveBooking(booking) {
    const updatedBookings = [...bookings, { ...booking, id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, restaurant: selectedRestaurant }];
    localStorage.setItem(BOOKING_KEY, JSON.stringify(updatedBookings));
    setBookings(updatedBookings);
    setSelectedRestaurant(null);
    navigate("bookings");
  }

  function cancelBooking(id) {
    setBookings((current) => current.filter((booking) => booking.id !== id));
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <button className="brand" onClick={() => navigate("home")} aria-label="Gather home"><span className="brand-mark">g.</span><span>gather<span className="brand-dot">.</span></span></button>
        <button className="mobile-toggle" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Toggle navigation">{mobileMenu ? <X /> : <Menu />}</button>
        <nav className={mobileMenu ? "main-nav open" : "main-nav"} aria-label="Main navigation">
          <button className={page === "home" ? "nav-link active" : "nav-link"} onClick={() => navigate("home")}>Find restaurants</button>
          <a className="nav-link" href="#how-it-works" onClick={() => setMobileMenu(false)}>How it works</a>
          <button className={page === "bookings" ? "nav-link active" : "nav-link"} onClick={() => navigate("bookings")}>My reservations <span className="booking-count">{bookings.length}</span></button>
        </nav>
        <button className="header-cta" onClick={() => navigate("home")}>Find a table <ArrowRight size={16} /></button>
      </header>

      {page === "home" && <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-line" /> A seat at the good table</p>
            <h1>Good food.<br /><em>Better</em> plans.</h1>
            <p className="hero-description">Find the places worth sharing, and save a seat for the people who make it special.</p>
            <a className="scroll-cue" href="#discover"><span className="scroll-icon"><ArrowDown size={16} /></span> Find your next favorite</a>
          </div>
          <div className="hero-art">
            <img className="hero-image" src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1500&q=90" alt="Warm, inviting restaurant dining room" />
            <div className="hero-image-overlay" />
            <div className="hero-note"><span className="note-star">✳</span><span>Make room<br />for something<br /><em>delicious.</em></span></div>
            <div className="image-caption"><span>01 — 04</span><span>Tables worth talking about</span></div>
          </div>
          <div className="hero-number">01<span> / 04</span></div>
        </section>

        <section className="search-section" id="discover">
          <div className="search-intro">
            <p className="eyebrow">The good stuff is close</p>
            <h2>Where are we<br />going <em>tonight?</em></h2>
            <p>Pick a place. We’ll find the table.</p>
          </div>
          <form className="search-card" onSubmit={searchRestaurants}>
            <div className="search-card-top"><span className="search-kicker">Start with a location</span><span className="step-count">01 <span>/ 02</span></span></div>
            <div className="location-fields">
              <div id="state" className="field" onClick={() => setStateOpen((open) => !open)}>
                <span className="field-label"><MapPin size={14} /> State</span>
                <button className="select-wrap location-trigger" type="button" aria-haspopup="listbox" aria-expanded={stateOpen} aria-controls="state-options">
                  <span>{state || (loadingStates ? "Loading states..." : "Choose a state")}</span><ChevronDown size={16} />
                </button>
                {stateOpen && <ul id="state-options" className="location-options" role="listbox">
                  {states.map((item) => <li key={item}><button type="button" role="option" aria-selected={state === item} onClick={(event) => { event.stopPropagation(); setState(item); setCityOpen(false); setStateOpen(false); }}>{item}</button></li>)}
                </ul>}
              </div>
              <span className="field-divider" />
              <div id="city" className="field" onClick={() => { if (state) setCityOpen((open) => !open); }}>
                <span className="field-label"><MapPin size={14} /> City</span>
                <button className="select-wrap location-trigger" type="button" aria-haspopup="listbox" aria-expanded={cityOpen} aria-controls="city-options">
                  <span>{city || (!state ? "Choose a state first" : loadingCities ? "Loading cities..." : "Choose a city")}</span><ChevronDown size={16} />
                </button>
                {cityOpen && <ul id="city-options" className="location-options" role="listbox">
                  {cities.map((item) => <li key={item}><button type="button" role="option" aria-selected={city === item} onClick={(event) => { event.stopPropagation(); setCity(item); setCityOpen(false); }}>{item}</button></li>)}
                </ul>}
              </div>
              <button id="searchBtn" className="search-button" type="submit" disabled={loadingRestaurants}><Search size={18} /><span>{loadingRestaurants ? "Searching..." : "Search"}</span><ArrowRight size={17} /></button>
            </div>
            {error && <p className="inline-error" role="alert">{error}</p>}
            <p className="search-footnote"><span className="tiny-spark">✳</span> A good night starts with a good table.</p>
          </form>
        </section>

        <section className="featured-section" id="how-it-works">
          <div className="section-heading">
            <div><p className="eyebrow">A little inspiration</p><h2>Places with <em>personality</em></h2></div>
            <p>Find your next favorite,<br />one table at a time.</p>
          </div>
          <Swiper className="featured-swiper" modules={[Navigation, Pagination]} navigation={{ nextEl: ".swiper-next", prevEl: ".swiper-prev" }} pagination={{ clickable: true }} spaceBetween={20} slidesPerView={1.12} breakpoints={{ 640: { slidesPerView: 2.1 }, 980: { slidesPerView: 3.2 } }}>
            {["The long lunch", "A table for two", "Something to celebrate", "Your new neighborhood spot"].map((title, index) => <SwiperSlide key={title}>
              <article className="feature-card"><img src={PHOTOS[index]} alt="" loading="lazy" /><div className="feature-gradient" /><span className="feature-index">0{index + 1} / 04</span><h3>{title}</h3><span className="feature-arrow"><ArrowRight size={18} /></span></article>
            </SwiperSlide>)}
          </Swiper>
          <div className="carousel-controls"><span>Curated for your next occasion</span><div><button className="swiper-prev" aria-label="Previous slide"><ArrowLeft size={17} /></button><button className="swiper-next" aria-label="Next slide"><ArrowRight size={17} /></button></div></div>
        </section>
        <footer className="site-footer"><span className="footer-brand">gather<span>.</span></span><span>Find a table. Make a memory.</span><span>© 2025 Gather</span></footer>
      </main>}

      {page === "results" && <main className="inner-page">
        <button className="back-link" onClick={() => navigate("home")}><ArrowLeft size={16} /> Change location</button>
        <div className="results-heading"><div><p className="eyebrow">A good place to start</p><h1>{restaurants.length} {restaurants.length === 1 ? "restaurant" : "restaurants"} available in <em>{city || "your city"}</em></h1><p className="results-location"><MapPin size={15} /> {city}{city && state ? ", " : ""}{state}</p></div><div className="results-total">{restaurants.length} {restaurants.length === 1 ? "place" : "places"} found</div></div>
        {loadingRestaurants ? <div className="loading-state"><span className="loader" /> Finding your places...</div> : restaurants.length ? <div className="restaurant-grid">
          {restaurants.map((restaurant, index) => <article className="restaurant-card" key={`${restaurant.id}-${index}`}>
            <div className="restaurant-photo"><img src={PHOTOS[index % PHOTOS.length]} alt="" loading="lazy" /><span className="photo-tag">A local favorite</span></div>
            <div className="restaurant-content"><div className="restaurant-title-row"><h2>{restaurant.name}</h2><span className="rating"><Star size={14} fill="currentColor" /> {restaurant.rating ? restaurant.rating.toFixed(1) : "New"}</span></div>
              <p className="restaurant-address"><MapPin size={14} /> {[restaurant.address, restaurant.city || city, restaurant.state || state].filter(Boolean).join(", ")}</p>
              <div className="restaurant-card-bottom"><span className="cuisine-label">Neighborhood dining</span><button className="outline-button" onClick={() => setSelectedRestaurant(restaurant)}>Book FREE Reservation <ArrowRight size={15} /></button></div>
            </div>
          </article>)}
        </div> : <div className="empty-state"><span className="empty-mark">✳</span><h2>No tables just yet.</h2><p>{error || "Try another location and we’ll see what’s cooking."}</p><button className="dark-button" onClick={() => navigate("home")}>Search another city <ArrowRight size={16} /></button></div>}
      </main>}

      {page === "bookings" && <main className="inner-page bookings-page">
        <div className="results-heading"><div><p className="eyebrow">Your plans, all in one place</p><h1>My <em>Bookings</em></h1><p className="results-location">Every good meal starts here.</p></div><span className="results-total">{bookings.length} saved</span></div>
        {bookings.length ? <div className="booking-list">{[...bookings].sort((a, b) => new Date(a.date) - new Date(b.date)).map((booking) => <article className="booking-card" key={booking.id}>
          <div className="booking-date"><span>{new Date(`${booking.date}T12:00:00`).toLocaleDateString("en-US", { month: "short" })}</span><strong>{new Date(`${booking.date}T12:00:00`).getDate()}</strong><small>{new Date(`${booking.date}T12:00:00`).toLocaleDateString("en-US", { weekday: "short" })}</small></div>
          <div className="booking-details"><span className="confirmed"><Check size={12} /> Confirmed</span><h3>{booking.restaurant?.name || "Restaurant"}</h3><p><MapPin size={14} /> {[booking.restaurant?.address, booking.restaurant?.city, booking.restaurant?.state].filter(Boolean).join(", ")}</p><div className="booking-meta"><span><Clock3 size={14} /> {booking.time}</span><span><Users size={14} /> {booking.guests} {booking.guests === 1 ? "guest" : "guests"}</span></div></div>
          <button className="cancel-button" onClick={() => cancelBooking(booking.id)}>Cancel reservation</button>
        </article>)}</div> : <div className="empty-state"><span className="empty-mark">✳</span><h2>Your table is waiting.</h2><p>When you book a restaurant, you’ll find all the details right here.</p><button className="dark-button" onClick={() => navigate("home")}>Find a restaurant <ArrowRight size={16} /></button></div>}
      </main>}

      {selectedRestaurant && <BookingModal restaurant={selectedRestaurant} dates={dates} bookings={bookings} onClose={() => setSelectedRestaurant(null)} onSave={saveBooking} />}
    </div>
  );
}

function BookingModal({ restaurant, dates, bookings, onClose, onSave }) {
  const [date, setDate] = useState(dateKey(dates[0]));
  const [time, setTime] = useState("");
  const [guests, setGuests] = useState("2");
  const [error, setError] = useState("");
  const availableTimes = TIMES.filter((slot) => !bookings.some((booking) => booking.restaurant?.id === restaurant.id && booking.date === date && booking.time === slot));

  function submit(event) {
    event.preventDefault();
    if (!time) {
      setError("Choose an available time to continue.");
      return;
    }
    onSave({ date, time, guests: Number(guests) });
  }

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <button className="modal-close" onClick={onClose} aria-label="Close reservation"><X size={19} /></button>
      <p className="eyebrow">Make it a date</p><h2 id="modal-title">Save your <em>seat.</em></h2>
      <p className="modal-restaurant"><MapPin size={14} /> {restaurant.name} · {[restaurant.city, restaurant.state].filter(Boolean).join(", ")}</p>
      <form onSubmit={submit}>
        <label className="modal-label"><CalendarDays size={15} /> Choose a day <span>Next 7 days</span></label>
        <p className="date-today">Today</p>
        <div className="date-options">{dates.map((item) => {
          const value = dateKey(item);
          return <button type="button" className={date === value ? "date-option selected" : "date-option"} key={value} onClick={() => { setDate(value); setTime(""); setError(""); }}><span>{item.toLocaleDateString("en-US", { weekday: "short" })}</span><strong>{item.getDate()}</strong><small>{item.toLocaleDateString("en-US", { month: "short" })}</small></button>;
        })}</div>
        <div className="times-heading"><label className="modal-label"><Clock3 size={15} /> Available times</label><span>Local time</span></div>
        {availableTimes.length ? TIME_PERIODS.map((period) => <div className="time-period" key={period.label}><p>{period.label}</p><div className="time-options">{period.times.filter((slot) => availableTimes.includes(slot)).map((slot) => <button type="button" className={time === slot ? "time-option selected" : "time-option"} key={slot} onClick={() => { setTime(slot); setError(""); }}>{slot}</button>)}</div></div>) : <p className="no-times">All times are booked on this date. Try another day.</p>}
        <label className="modal-label guests-label"><Users size={15} /> Guests <select value={guests} onChange={(event) => setGuests(event.target.value)}>{[1, 2, 3, 4, 5, 6, 7, 8].map((count) => <option key={count} value={count}>{count} {count === 1 ? "guest" : "guests"}</option>)}</select></label>
        {error && <p className="inline-error" role="alert">{error}</p>}
        <button className="confirm-button" type="submit">Confirm reservation <ArrowRight size={17} /></button>
        <p className="modal-footnote"><Check size={13} /> Your reservation will be saved on this device.</p>
      </form>
    </section>
  </div>;
}

export default App;
