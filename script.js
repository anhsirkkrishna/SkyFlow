// --- Weather code mapping ---
const weatherCodes = {
  0: { desc: "Clear Sky", icon: "☀️", bg: "bg-sunny" },
  1: { desc: "Mainly Clear", icon: "🌤️", bg: "bg-sunny" },
  2: { desc: "Partly Cloudy", icon: "⛅", bg: "bg-cloudy" },
  3: { desc: "Overcast", icon: "☁️", bg: "bg-cloudy" },
  45: { desc: "Fog", icon: "🌫️", bg: "bg-foggy" },
  48: { desc: "Depositing Rime Fog", icon: "🌫️", bg: "bg-foggy" },
  51: { desc: "Light Drizzle", icon: "🌦️", bg: "bg-rainy" },
  53: { desc: "Moderate Drizzle", icon: "🌦️", bg: "bg-rainy" },
  55: { desc: "Dense Drizzle", icon: "🌧️", bg: "bg-rainy" },
  56: { desc: "Freezing Drizzle", icon: "🌧️", bg: "bg-rainy" },
  57: { desc: "Heavy Freezing Drizzle", icon: "🌧️", bg: "bg-rainy" },
  61: { desc: "Slight Rain", icon: "🌧️", bg: "bg-rainy" },
  63: { desc: "Moderate Rain", icon: "🌧️", bg: "bg-rainy" },
  65: { desc: "Heavy Rain", icon: "🌧️", bg: "bg-rainy" },
  66: { desc: "Freezing Rain", icon: "🌧️", bg: "bg-rainy" },
  67: { desc: "Heavy Freezing Rain", icon: "🌧️", bg: "bg-rainy" },
  71: { desc: "Slight Snowfall", icon: "🌨️", bg: "bg-snowy" },
  73: { desc: "Moderate Snowfall", icon: "❄️", bg: "bg-snowy" },
  75: { desc: "Heavy Snowfall", icon: "❄️", bg: "bg-snowy" },
  77: { desc: "Snow Grains", icon: "🌨️", bg: "bg-snowy" },
  80: { desc: "Slight Rain Showers", icon: "🌦️", bg: "bg-rainy" },
  81: { desc: "Moderate Rain Showers", icon: "🌧️", bg: "bg-rainy" },
  82: { desc: "Violent Rain Showers", icon: "⛈️", bg: "bg-stormy" },
  85: { desc: "Slight Snow Showers", icon: "🌨️", bg: "bg-snowy" },
  86: { desc: "Heavy Snow Showers", icon: "❄️", bg: "bg-snowy" },
  95: { desc: "Thunderstorm", icon: "⛈️", bg: "bg-stormy" },
  96: { desc: "Thunderstorm + Hail", icon: "⛈️", bg: "bg-stormy" },
  99: { desc: "Thunderstorm + Heavy Hail", icon: "⛈️", bg: "bg-stormy" },
};

function getWindDirection(deg) {
  const dirs = [
    "N",
    "NNE",
    "NE",
    "ENE",
    "E",
    "ESE",
    "SE",
    "SSE",
    "S",
    "SSW",
    "SW",
    "WSW",
    "W",
    "WNW",
    "NW",
    "NNW",
  ];
  return dirs[Math.round(deg / 22.5) % 16];
}

// DOM refs
const cityInput = document.getElementById("cityInput");
const loader = document.getElementById("loader");
const errorBox = document.getElementById("errorBox");
const errorMsg = document.getElementById("errorMsg");
const weatherResult = document.getElementById("weatherResult");

// Enter key triggers search
cityInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") fetchWeather();
});

async function fetchWeather() {
  const city = cityInput.value.trim();
  if (!city) {
    showError("Please enter a city name.");
    return;
  }

  // Reset UI
  weatherResult.classList.add("hidden");
  errorBox.classList.add("hidden");
  loader.classList.remove("hidden");

  try {
    // 1️⃣ Geocode city name → lat/lon
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`,
    );
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      showError(`City "${city}" not found. Try another name.`);
      return;
    }

    const place = geoData.results[0];
    const lat = place.latitude;
    const lon = place.longitude;

    // 2️⃣ Fetch current weather
    const wxRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`,
    );
    const wxData = await wxRes.json();
    const cw = wxData.current_weather;

    // 3️⃣ Map weather code
    const info = weatherCodes[cw.weathercode] || {
      desc: "Unknown",
      icon: "🌍",
      bg: "bg-default",
    };

    // Check if nighttime (is_day === 0)
    const bgClass = cw.is_day === 0 ? "bg-night" : info.bg;

    // 4️⃣ Update background
    document.body.className = `${bgClass} flex items-center justify-center p-4`;

    // 5️⃣ Populate data
    document.getElementById("cityName").textContent = place.name;
    document.getElementById("country").textContent = [
      place.admin1,
      place.country,
    ]
      .filter(Boolean)
      .join(", ");
    document.getElementById("temperature").textContent = Math.round(
      cw.temperature,
    );
    document.getElementById("weatherDesc").textContent = info.desc;
    document.getElementById("weatherIcon").textContent =
      cw.is_day === 0 ? "🌙" : info.icon;

    document.getElementById("windSpeed").textContent = cw.windspeed + " km/h";
    document.getElementById("windDir").textContent =
      getWindDirection(cw.winddirection) + ` (${cw.winddirection}°)`;
    document.getElementById("windArrow").style.transform =
      `rotate(${cw.winddirection}deg)`;

    document.getElementById("conditionLabel").textContent = info.desc;

    // Parse time
    const timeParts = cw.time.split("T");
    document.getElementById("localTime").textContent = timeParts[1] || cw.time;

    document.getElementById("lat").textContent = lat.toFixed(2) + "°";
    document.getElementById("lon").textContent = lon.toFixed(2) + "°";
    document.getElementById("elevation").textContent =
      (wxData.elevation || "N/A") + " m";

    // Show result
    loader.classList.add("hidden");
    weatherResult.classList.remove("hidden");

    // Re-trigger animations
    weatherResult.querySelectorAll(".fade-in-up, .slide-in").forEach((el) => {
      el.style.animation = "none";
      el.offsetHeight; // reflow
      el.style.animation = "";
    });
  } catch (err) {
    console.error(err);
    showError(
      "Something went wrong. Please check your connection and try again.",
    );
  }
}

function showError(msg) {
  loader.classList.add("hidden");
  weatherResult.classList.add("hidden");
  errorMsg.textContent = msg;
  errorBox.classList.remove("hidden");
}

// Focus input on load
window.addEventListener("DOMContentLoaded", () => cityInput.focus());
