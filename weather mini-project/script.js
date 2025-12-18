const API_BASE = "https://api.open-meteo.com/v1/forecast";
    const AQI_BASE = "https://air-quality-api.open-meteo.com/v1/air-quality";

    const weatherIcons = {
      0: "☀️", 1: "🌤️", 2: "⛅", 3: "☁️", 45: "🌫️", 48: "🌫️",
      51: "🌦️", 53: "🌧️", 55: "🌧️", 61: "🌧️", 63: "🌧️", 65: "🌧️",
      80: "🌦️", 81: "🌧️", 82: "⛈️"
    };

    const conditionMap = {
      0: "Sunny", 1: "Mainly Clear", 2: "Partly Cloudy", 3: "Overcast",
      45: "Fog", 48: "Fog", 51: "Light Drizzle", 53: "Moderate Drizzle",
      55: "Heavy Drizzle", 61: "Light Rain", 63: "Moderate Rain",
      65: "Heavy Rain", 80: "Showers", 81: "Rain Showers", 82: "Heavy Showers"
    };

    

    async function fetchWeather(lat, lon, cityName = "") {
      try {
        const response = await fetch(`${API_BASE}?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m,relative_humidity_2m,visibility&daily=temperature_2m_max,temperature_2m_min,weathercode,sunrise,sunset,apparent_temperature_max&timezone=auto`);
        const data = await response.json();

        document.getElementById("temperature").textContent = `${data.current_weather.temperature}°C`;
        const weatherCode = data.current_weather.weathercode;
        document.getElementById("description").textContent = `${weatherIcons[weatherCode] || "❓"}`;
        document.getElementById("condition-text").textContent = conditionMap[weatherCode] || "Unknown Weather";
        document.getElementById("date").textContent = new Date().toDateString();
        document.getElementById("location").textContent = cityName;
        document.getElementById("sunrise").textContent = new Date(data.daily.sunrise[0]).toLocaleTimeString();
        document.getElementById("sunset").textContent = new Date(data.daily.sunset[0]).toLocaleTimeString();
        document.getElementById("humidity").textContent = `${data.hourly.relative_humidity_2m[0]}%`;
        document.getElementById("pressure").textContent = `1020 hPa`;
        document.getElementById("visibility").textContent = `${(data.hourly.visibility[0]/1000).toFixed(1)} km`;
        document.getElementById("feels-like").textContent = `${data.daily.apparent_temperature_max[0]}°C`;

        const forecastHTML = data.daily.time.map((date, i) => {
          const day = new Date(date).toLocaleDateString(undefined, { weekday: "short" });
          const icon = weatherIcons[data.daily.weathercode[i]] || "🌧️";
          const max = data.daily.temperature_2m_max[i];
          const min = data.daily.temperature_2m_min[i];
          return `<div class="day-block"><span>${day}</span> <span>${icon}</span> <span>${min}° / ${max}°C</span></div>`;
        }).join("");

        document.getElementById("forecast-container").innerHTML = forecastHTML;

        const hourlyHTML = data.hourly.temperature_2m.slice(0, 12).map((temp, i) => {
          const time = new Date(data.hourly.time[i]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          return `<div><strong>${time}</strong><br>${temp}°C</div>`;
        }).join("");
        document.getElementById("hourly-forecast").innerHTML = hourlyHTML;

        fetchAQI(lat, lon);
     } catch (err) {
        alert("Failed to fetch weather data. Please try again.");
        console.error("Weather error:", err);
      }
    }

    async function fetchAQI(lat, lon) {
  try {
    const res = await fetch(`${AQI_BASE}?latitude=${lat}&longitude=${lon}&hourly=pm10,pm2_5,so2,no2,o3&timezone=auto`);
    const data = await res.json();

    
    const pm2_5 = data.hourly.pm2_5.find(val => val !== null);
    const no2 = data.hourly.no2.find(val => val !== null);
    
    
    if (pm2_5 == null || no2 == null) {
      document.getElementById("aqi").innerHTML = `Air Quality data not available`;
      return;
    }

    
    function getAQIDescription(pm) {
      if (pm <= 12) return "Good";
      if (pm <= 35.4) return "Moderate";
      if (pm <= 55.4) return "Unhealthy for Sensitive Groups";
      if (pm <= 150.4) return "Unhealthy";
      return "Very Unhealthy";
    }

    const aqiDescription = getAQIDescription(pm2_5);

    document.getElementById("aqi").innerHTML = `
      PM2.5: ${pm2_5} µg/m³ (${aqiDescription})<br>
      NO₂: ${no2} µg/m³
    `;
  } catch (err) {
    console.error("AQI error:", err);
    document.getElementById("aqi").textContent = "Failed to load air quality.";
  }
}


    async function geocodeCity(city) {
      try {
        const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1`);
        const data = await res.json();
        if (data.results && data.results.length > 0) {
          const { latitude, longitude, name } = data.results[0];
          fetchWeather(latitude, longitude, name);
        } else {
          alert("City not found. Please check the name and try again.");
        }
      } catch (err) {
        alert("Error fetching city coordinates. Please try again.");
        console.error("Geocode error:", err);
      }
    }

    function update7DayForecast(data) {
  const container = document.getElementById("forecast-container");
  container.innerHTML = "";
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const date = new Date();
    date.setDate(today.getDate() + i);
    const dayName = date.toLocaleDateString("en-US", { weekday: "short" });
    const fullDate = date.toLocaleDateString("en-US", { day: "2-digit", month: "short" });
    const block = document.createElement("div");
    block.className = "day-block";
    block.innerHTML = `
      <span>${dayName} <span class="date">(${fullDate})</span></span>
      <span>--°C</span>
      <span>🌤️</span>
    `;
    container.appendChild(block);
  }
}

update7DayForecast({});

    document.getElementById("city-input").addEventListener("keypress", function (e) {
      if (e.key === "Enter") geocodeCity(this.value);
    });

    document.getElementById("search-btn").addEventListener("click", () => {
      const input = document.getElementById("city-input").value;
      if (input) geocodeCity(input);
    });

    document.getElementById("current-location").addEventListener("click", () => {
      navigator.geolocation.getCurrentPosition(pos => {
        const { latitude, longitude } = pos.coords;
        fetchWeather(latitude, longitude, "Your Location");
      }, err => {
        console.log("Failed to access your location. Please check your browser settings.");
        console.error("Geolocation error:", err);
      });
    });

    window.onload = () => {
      navigator.geolocation.getCurrentPosition(pos => {
        const { latitude, longitude } = pos.coords;
        fetchWeather(latitude, longitude, "Your Location");
      }, err => {
        console.error("Initial geolocation error:", err);
      });
    };

    const suggestionBox = document.getElementById("suggestions");
const inputBox = document.getElementById("city-input");

inputBox.addEventListener("input", async () => {
  const query = inputBox.value.trim();
  if (query.length < 2) {
    suggestionBox.innerHTML = "";
    return;
  }

  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${query}&count=5`);
    const data = await res.json();
    if (data.results) {
      suggestionBox.innerHTML = data.results.map(city => {
        const display = `${city.name}, ${city.country}`;
        return `<div data-lat="${city.latitude}" data-lon="${city.longitude}" data-name="${display}">${display}</div>`;
      }).join("");
    }
  } catch (err) {
    console.error("Suggestion fetch error:", err);
  }
});


suggestionBox.addEventListener("click", (e) => {
  if (e.target && e.target.dataset.lat) {
    const lat = e.target.dataset.lat;
    const lon = e.target.dataset.lon;
    const name = e.target.dataset.name;
    inputBox.value = name;
    suggestionBox.innerHTML = "";
    fetchWeather(lat, lon, name);
  }
});


document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-container")) {
    suggestionBox.innerHTML = "";
  }
});

document.getElementById("show-graph-btn").addEventListener("click", () => {
  function getCityFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("city");
}

document.addEventListener("DOMContentLoaded", () => {
  const city = getCityFromURL();
  if (city) {
    document.getElementById("cityInput").value = city;
    getMonthlyWeather(city);
  }
});

  if (!city) {
    alert("Please search or enter a city first!");
    return;
  }
  const encodedCity = encodeURIComponent(city);
  window.open(`chart.html?city=${encodedCity}`, "_blank");
});


  const searchInput = document.getElementById('city-input');
  const searchip = document.getElementById('current-location');

  document.addEventListener('click', function (event) {
    
    if (event.target === searchip) {
      searchInput.value = '';
    }
  });
