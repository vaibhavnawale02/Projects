const OPENWEATHER_API_KEY = 'YOUR_OPENWEATHERMAP_API_KEY'; // Replace with your key

async function getCoordinates(city) {
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${city}`);
  const data = await response.json();
  if (!data.results) throw new Error("City not found");
  const { latitude, longitude } = data.results[0];
  return { latitude, longitude };
}

async function getWeather(city) {
  const { latitude, longitude } = await getCoordinates(city);

  const weatherRes = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,surface_pressure&timezone=auto`
  );
  const weatherData = await weatherRes.json();
  const current = weatherData.current;

  const aqiRes = await fetch(
    `https://api.openweathermap.org/data/2.5/air_pollution?lat=${latitude}&lon=${longitude}&appid=${OPENWEATHER_API_KEY}`
  );
  const aqiData = await aqiRes.json();

  const aqi = aqiData.list[0].main.aqi;

  return {
    city,
    temperature: current.temperature_2m,
    humidity: current.relative_humidity_2m,
    pressure: current.surface_pressure,
    aqi,
  };
}

function getAQIDescription(aqi) {
  const levels = ["Good", "Fair", "Moderate", "Poor", "Very Poor"];
  return levels[aqi - 1] || "Unknown";
}

async function compareWeather() {
  const city1 = document.getElementById("city1").value.trim();
  const city2 = document.getElementById("city2").value.trim();

  if (!city1 || !city2) {
    alert("Please enter both cities!");
    return;
  }

  try {
    const [weather1, weather2] = await Promise.all([
      getWeather(city1),
      getWeather(city2)
    ]);

    // Comparison logic: green (better), red (worse), yellow (equal)
    const getColor = (a, b, inverse = false) => {
      if (a === b) return "yellow";
      const better = inverse ? a < b : a > b;
      return better ? "lightgreen" : "tomato";
    };

    const tempColor1 = getColor(weather1.temperature, weather2.temperature);
    const tempColor2 = getColor(weather2.temperature, weather1.temperature);

    const humColor1 = getColor(weather1.humidity, weather2.humidity, true);
    const humColor2 = getColor(weather2.humidity, weather1.humidity, true);

    const pressColor1 = getColor(weather1.pressure, weather2.pressure);
    const pressColor2 = getColor(weather2.pressure, weather1.pressure);

    const aqiColor1 = getColor(weather1.aqi, weather2.aqi, true);
    const aqiColor2 = getColor(weather2.aqi, weather1.aqi, true);

    document.getElementById("result").innerHTML = `
      <div class="city-box">
        <h2>${weather1.city}</h2>
        <p style="color: ${tempColor1}">🌡️ Temp: ${weather1.temperature} °C</p>
        <p style="color: ${humColor1}">💧 Humidity: ${weather1.humidity}%</p>
        <p style="color: ${pressColor1}">🔵 Pressure: ${weather1.pressure} hPa</p>
        <p style="color: ${aqiColor1}">🌫️ Air Quality: ${getAQIDescription(weather1.aqi)} (AQI ${weather1.aqi})</p>
      </div>

      <div class="city-box">
        <h2>${weather2.city}</h2>
        <p style="color: ${tempColor2}">🌡️ Temp: ${weather2.temperature} °C</p>
        <p style="color: ${humColor2}">💧 Humidity: ${weather2.humidity}%</p>
        <p style="color: ${pressColor2}">🔵 Pressure: ${weather2.pressure} hPa</p>
        <p style="color: ${aqiColor2}">🌫️ Air Quality: ${getAQIDescription(weather2.aqi)} (AQI ${weather2.aqi})</p>
      </div>
    `;
  } catch (err) {
    console.error(err);
    alert("Error fetching weather: " + err.message);
  }
}



async function suggestCities(input, listId) {
  const query = input.value.trim();
  const suggestionBox = document.getElementById(listId);

  if (query.length < 2) {
    suggestionBox.innerHTML = "";
    return;
  }

  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${query}&count=5`);
    const data = await res.json();

    if (!data.results) {
      suggestionBox.innerHTML = "";
      return;
    }

    suggestionBox.innerHTML = data.results
      .map(city => `<li onclick="selectSuggestion('${city.name}, ${city.country}', '${input.id}', '${listId}')">${city.name}, ${city.country}</li>`)
      .join("");
  } catch (err) {
    console.error("Error fetching suggestions", err);
  }
}

function selectSuggestion(cityName, inputId, listId) {
  document.getElementById(inputId).value = cityName;
  document.getElementById(listId).innerHTML = "";
}
