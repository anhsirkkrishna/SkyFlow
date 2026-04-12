const weatherCodes = {
  0: { desc: "Clear Sky", icon: "☀️", bg: "bg-sunny", cat: "clear" },
  1: { desc: "Mainly Clear", icon: "🌤️", bg: "bg-sunny", cat: "clear" },
  2: { desc: "Partly Cloudy", icon: "⛅", bg: "bg-cloudy", cat: "cloudy" },
  3: { desc: "Overcast", icon: "☁️", bg: "bg-cloudy", cat: "cloudy" },
  45: { desc: "Fog", icon: "🌫️", bg: "bg-foggy", cat: "foggy" },
  48: { desc: "Depositing Rime Fog", icon: "🌫️", bg: "bg-foggy", cat: "foggy" },
  51: { desc: "Light Drizzle", icon: "🌦️", bg: "bg-rainy", cat: "rainy" },
  53: { desc: "Moderate Drizzle", icon: "🌦️", bg: "bg-rainy", cat: "rainy" },
  55: { desc: "Dense Drizzle", icon: "🌧️", bg: "bg-rainy", cat: "rainy" },
  56: { desc: "Freezing Drizzle", icon: "🌧️", bg: "bg-rainy", cat: "rainy" },
  57: {
    desc: "Heavy Freezing Drizzle",
    icon: "🌧️",
    bg: "bg-rainy",
    cat: "rainy",
  },
  61: { desc: "Slight Rain", icon: "🌧️", bg: "bg-rainy", cat: "rainy" },
  63: { desc: "Moderate Rain", icon: "🌧️", bg: "bg-rainy", cat: "rainy" },
  65: { desc: "Heavy Rain", icon: "🌧️", bg: "bg-rainy", cat: "rainy" },
  66: { desc: "Freezing Rain", icon: "🌧️", bg: "bg-rainy", cat: "rainy" },
  67: { desc: "Heavy Freezing Rain", icon: "🌧️", bg: "bg-rainy", cat: "rainy" },
  71: { desc: "Slight Snowfall", icon: "🌨️", bg: "bg-snowy", cat: "snowy" },
  73: { desc: "Moderate Snowfall", icon: "❄️", bg: "bg-snowy", cat: "snowy" },
  75: { desc: "Heavy Snowfall", icon: "❄️", bg: "bg-snowy", cat: "snowy" },
  77: { desc: "Snow Grains", icon: "🌨️", bg: "bg-snowy", cat: "snowy" },
  80: { desc: "Slight Rain Showers", icon: "🌦️", bg: "bg-rainy", cat: "rainy" },
  81: {
    desc: "Moderate Rain Showers",
    icon: "🌧️",
    bg: "bg-rainy",
    cat: "rainy",
  },
  82: {
    desc: "Violent Rain Showers",
    icon: "⛈️",
    bg: "bg-stormy",
    cat: "stormy",
  },
  85: { desc: "Slight Snow Showers", icon: "🌨️", bg: "bg-snowy", cat: "snowy" },
  86: { desc: "Heavy Snow Showers", icon: "❄️", bg: "bg-snowy", cat: "snowy" },
  95: { desc: "Thunderstorm", icon: "⛈️", bg: "bg-stormy", cat: "stormy" },
  96: {
    desc: "Thunderstorm + Hail",
    icon: "⛈️",
    bg: "bg-stormy",
    cat: "stormy",
  },
  99: {
    desc: "Thunderstorm + Heavy Hail",
    icon: "⛈️",
    bg: "bg-stormy",
    cat: "stormy",
  },
};

let currentUnit = "celsius";
let currentTempC = null;
let currentData = null;
let savedCities = JSON.parse(localStorage.getItem("wscope_saved") || "[]");
let recentSearches = JSON.parse(localStorage.getItem("wscope_recent") || "[]");
let autocompleteTimer = null;
let selectedAutoIdx = -1;
let autoResults = [];

const cityInput = document.getElementById("cityInput");
const loader = document.getElementById("loader");
const errorBox = document.getElementById("errorBox");
const errorMsg = document.getElementById("errorMsg");
const weatherResult = document.getElementById("weatherResult");
const autocompleteDD = document.getElementById("autocompleteDropdown");
const clearBtn = document.getElementById("clearBtn");
const filterBar = document.getElementById("filterBar");
const historyPanel = document.getElementById("historyPanel");

window.addEventListener("DOMContentLoaded", () => {
  cityInput.focus();
  updateClock();
  setInterval(updateClock, 1000);
  renderRecentSearches();
  if (savedCities.length) {
    historyPanel.classList.remove("hidden");
    filterBar.classList.remove("hidden");
    renderHistory();
  }
});

function updateClock() {
  const el = document.getElementById("headerTime");
  if (el)
    el.textContent = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
}

cityInput.addEventListener("input", () => {
  const val = cityInput.value.trim();
  clearBtn.classList.toggle("hidden", !val);
  handleAutocomplete(val);
});

clearBtn.addEventListener("click", () => {
  cityInput.value = "";
  clearBtn.classList.add("hidden");
  closeAutocomplete();
  cityInput.focus();
});

cityInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    if (selectedAutoIdx >= 0 && autoResults[selectedAutoIdx]) {
      selectAutocomplete(autoResults[selectedAutoIdx]);
    } else {
      fetchWeather();
    }
    return;
  }
  if (e.key === "ArrowDown") {
    navigateAuto(1);
    e.preventDefault();
  }
  if (e.key === "ArrowUp") {
    navigateAuto(-1);
    e.preventDefault();
  }
  if (e.key === "Escape") {
    closeAutocomplete();
  }
});

async function handleAutocomplete(query) {
  clearTimeout(autocompleteTimer);
  if (query.length < 2) {
    closeAutocomplete();
    return;
  }
  autocompleteTimer = setTimeout(async () => {
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`,
      );
      const data = await res.json();
      autoResults = data.results || [];
      renderAutocomplete(autoResults, query);
    } catch (_) {
      closeAutocomplete();
    }
  }, 280);
}

function renderAutocomplete(results, query) {
  if (!results.length) {
    closeAutocomplete();
    return;
  }
  selectedAutoIdx = -1;
  autocompleteDD.innerHTML = results
    .map((r, i) => {
      const label = [r.name, r.admin1, r.country].filter(Boolean).join(", ");
      const highlighted = label.replace(
        new RegExp(`(${escapeReg(query)})`, "gi"),
        "<mark>$1</mark>",
      );
      return `<div class="auto-item" data-idx="${i}" onclick="selectAutocomplete(autoResults[${i}])">
      <span class="auto-icon">📍</span>
      <span>${highlighted}</span>
      <span class="auto-country">${r.country_code || ""}</span>
    </div>`;
    })
    .join("");
  autocompleteDD.classList.remove("hidden");
}

function navigateAuto(dir) {
  const items = autocompleteDD.querySelectorAll(".auto-item");
  if (!items.length) return;
  items[selectedAutoIdx]?.classList.remove("active");
  selectedAutoIdx = (selectedAutoIdx + dir + items.length) % items.length;
  items[selectedAutoIdx]?.classList.add("active");
  cityInput.value = autoResults[selectedAutoIdx]?.name || cityInput.value;
}

function selectAutocomplete(place) {
  cityInput.value = place.name;
  closeAutocomplete();
  fetchWeather(place);
}

function closeAutocomplete() {
  autocompleteDD.classList.add("hidden");
  autocompleteDD.innerHTML = "";
  selectedAutoIdx = -1;
  autoResults = [];
}

document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-section")) closeAutocomplete();
});

function addRecentSearch(cityName) {
  recentSearches = [
    cityName,
    ...recentSearches.filter((c) => c !== cityName),
  ].slice(0, 5);
  localStorage.setItem("wscope_recent", JSON.stringify(recentSearches));
  renderRecentSearches();
}

function renderRecentSearches() {
  const wrap = document.getElementById("recentSearches");
  const list = document.getElementById("recentList");
  if (!recentSearches.length) {
    wrap.classList.add("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  list.innerHTML = recentSearches
    .map(
      (c) =>
        `<button class="recent-chip" onclick="cityInput.value='${c}';fetchWeather()">${c}</button>`,
    )
    .join("");
}

function clearRecentSearches() {
  recentSearches = [];
  localStorage.removeItem("wscope_recent");
  renderRecentSearches();
}

function setUnit(unit) {
  currentUnit = unit;
  document.querySelectorAll(".toggle-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.unit === unit);
  });
  if (currentTempC !== null) {
    const display =
      unit === "fahrenheit"
        ? Math.round((currentTempC * 9) / 5 + 32)
        : Math.round(currentTempC);
    document.getElementById("temperature").textContent = display;
    document.getElementById("tempUnit").textContent =
      unit === "fahrenheit" ? "°F" : "°C";
  }
}

async function fetchWeather(preloadedPlace = null) {
  const city = cityInput.value.trim();
  if (!city) {
    showError("Please enter a city name.");
    return;
  }

  closeAutocomplete();
  weatherResult.classList.add("hidden");
  errorBox.classList.add("hidden");
  loader.classList.remove("hidden");

  try {
    let place = preloadedPlace;

    if (!place) {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=5&language=en&format=json`,
      );
      const geoData = await geoRes.json();
      if (!geoData.results?.length) {
        showError(`City "${city}" not found. Try another name.`);
        return;
      }
      place = geoData.results[0];
    }

    const lat = place.latitude;
    const lon = place.longitude;

    const wxRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`,
    );
    const wxData = await wxRes.json();
    const cw = wxData.current_weather;

    const info = weatherCodes[cw.weathercode] || {
      desc: "Unknown",
      icon: "🌍",
      bg: "bg-default",
      cat: "clear",
    };
    const bgClass = cw.is_day === 0 ? "bg-night" : info.bg;

    document.body.className = `${bgClass}`;

    currentTempC = cw.temperature;
    const displayTemp =
      currentUnit === "fahrenheit"
        ? Math.round((cw.temperature * 9) / 5 + 32)
        : Math.round(cw.temperature);

    document.getElementById("cityName").textContent = place.name;
    document.getElementById("country").textContent = [
      place.admin1,
      place.country,
    ]
      .filter(Boolean)
      .join(", ");
    document.getElementById("temperature").textContent = displayTemp;
    document.getElementById("tempUnit").textContent =
      currentUnit === "fahrenheit" ? "°F" : "°C";
    document.getElementById("feelsLike").textContent =
      `Feels like ${displayTemp - 2}${currentUnit === "fahrenheit" ? "°F" : "°C"}`;
    document.getElementById("weatherDesc").textContent = info.desc;
    document.getElementById("weatherIcon").textContent =
      cw.is_day === 0 ? "🌙" : info.icon;
    document.getElementById("dayNightBadge").textContent =
      cw.is_day === 0 ? "🌃 Night" : "🌅 Day";

    document.getElementById("windSpeed").textContent = cw.windspeed + " km/h";
    document.getElementById("windDir").textContent =
      getWindDirection(cw.winddirection) + ` (${cw.winddirection}°)`;
    document.getElementById("windArrow").style.transform =
      `rotate(${cw.winddirection}deg)`;
    document.getElementById("conditionLabel").textContent = info.desc;

    const timeParts = cw.time.split("T");
    document.getElementById("localTime").textContent = timeParts[1] || cw.time;
    document.getElementById("lat").textContent = lat.toFixed(4) + "°";
    document.getElementById("lon").textContent = lon.toFixed(4) + "°";
    document.getElementById("elevation").textContent =
      (wxData.elevation || "N/A") + " m";

    currentData = {
      id: Date.now(),
      name: place.name,
      country: [place.admin1, place.country].filter(Boolean).join(", "),
      tempC: cw.temperature,
      windspeed: cw.windspeed,
      winddirection: cw.winddirection,
      weathercode: cw.weathercode,
      desc: info.desc,
      icon: cw.is_day === 0 ? "🌙" : info.icon,
      bg: bgClass,
      cat: info.cat,
      lat,
      lon,
      savedAt: new Date().toISOString(),
    };

    updateBookmarkBtn();

    addRecentSearch(place.name);

    filterBar.classList.remove("hidden");

    loader.classList.add("hidden");
    weatherResult.classList.remove("hidden");
    weatherResult.querySelectorAll(".fade-in-up").forEach((el) => {
      el.style.animation = "none";
      el.offsetHeight;
      el.style.animation = "";
    });
  } catch (err) {
    console.error(err);
    showError(
      "Something went wrong. Please check your connection and try again.",
    );
  }
}

function bookmarkCurrent() {
  if (!currentData) return;
  const exists = savedCities.find((c) => c.name === currentData.name);
  if (exists) {
    savedCities = savedCities.filter((c) => c.name !== currentData.name);
  } else {
    savedCities.unshift({ ...currentData });
  }
  localStorage.setItem("wscope_saved", JSON.stringify(savedCities));
  updateBookmarkBtn();
  historyPanel.classList.toggle("hidden", !savedCities.length);
  renderHistory();
}

function updateBookmarkBtn() {
  if (!currentData) return;
  const saved = savedCities.find((c) => c.name === currentData.name);
  document.getElementById("bookmarkIcon").textContent = saved ? "✅" : "🔖";
  document.getElementById("bookmarkLabel").textContent = saved
    ? "Saved!"
    : "Save City";
}

function shareWeather() {
  if (!currentData) return;
  const unit = currentUnit === "fahrenheit" ? "°F" : "°C";
  const temp =
    currentUnit === "fahrenheit"
      ? Math.round((currentData.tempC * 9) / 5 + 32)
      : Math.round(currentData.tempC);
  const text = `🌤 Weather in ${currentData.name}: ${temp}${unit}, ${currentData.desc}. Wind: ${currentData.windspeed} km/h`;
  if (navigator.share) {
    navigator.share({ title: "WeatherScope", text });
  } else {
    navigator.clipboard
      .writeText(text)
      .then(() => alert("Copied to clipboard!"));
  }
}

function renderHistory() {
  const sortVal = document.getElementById("sortSelect")?.value || "recent";
  const filterVal = document.getElementById("conditionFilter")?.value || "all";
  const searchVal =
    document.getElementById("historySearch")?.value.toLowerCase() || "";

  let list = [...savedCities];

  if (filterVal !== "all") {
    list = list.filter((c) => c.cat === filterVal);
  }

  if (searchVal) {
    list = list.filter(
      (c) =>
        c.name.toLowerCase().includes(searchVal) ||
        c.country.toLowerCase().includes(searchVal),
    );
  }

  list.sort((a, b) => {
    if (sortVal === "temp-asc") return a.tempC - b.tempC;
    if (sortVal === "temp-desc") return b.tempC - a.tempC;
    if (sortVal === "name") return a.name.localeCompare(b.name);
    if (sortVal === "wind") return b.windspeed - a.windspeed;
    return new Date(b.savedAt) - new Date(a.savedAt);
  });

  const histList = document.getElementById("historyList");
  if (!list.length) {
    histList.innerHTML = `<p class="history-empty">No saved cities match your filter.</p>`;
    return;
  }

  histList.innerHTML = list
    .map((c) => {
      const unit = currentUnit === "fahrenheit" ? "°F" : "°C";
      const temp =
        currentUnit === "fahrenheit"
          ? Math.round((c.tempC * 9) / 5 + 32)
          : Math.round(c.tempC);
      return `
      <div class="history-card glass" onclick="loadSaved('${encodeURIComponent(c.name)}')">
        <div class="history-icon">${c.icon}</div>
        <div class="history-info">
          <strong>${c.name}</strong>
          <span>${c.country}</span>
        </div>
        <div class="history-temp">${temp}${unit}</div>
        <div class="history-wind">💨 ${c.windspeed} km/h</div>
        <button class="history-remove" onclick="removeSaved(event,'${encodeURIComponent(c.name)}')">✕</button>
      </div>`;
    })
    .join("");
}

function loadSaved(encodedName) {
  cityInput.value = decodeURIComponent(encodedName);
  fetchWeather();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function removeSaved(e, encodedName) {
  e.stopPropagation();
  const name = decodeURIComponent(encodedName);
  savedCities = savedCities.filter((c) => c.name !== name);
  localStorage.setItem("wscope_saved", JSON.stringify(savedCities));
  if (currentData?.name === name) updateBookmarkBtn();
  historyPanel.classList.toggle("hidden", !savedCities.length);
  renderHistory();
}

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

function showError(msg) {
  loader.classList.add("hidden");
  weatherResult.classList.add("hidden");
  errorMsg.textContent = msg;
  errorBox.classList.remove("hidden");
}

function escapeReg(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
