let chart;

async function getMonthlyWeather(cityName) {
  const city = cityName || document.getElementById("cityInput").value.trim();
  if (!city) return alert("Please enter a city name");
  // 1. Get latitude and longitude
  const geoURL = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
  const geoRes = await fetch(geoURL);
  const geoData = await geoRes.json();

  if (!geoData.results || geoData.results.length === 0) {
    alert("City not found.");
    return;
  }

  const { latitude, longitude, name, country } = geoData.results[0];

  // 2. Get start and end of the current month
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();

  const startDate = new Date(year, month, 1);
  const endDate = new Date(year, month + 1, 0);

  const formatDate = date => date.toISOString().split('T')[0];
  const start = formatDate(startDate);
  const end = formatDate(endDate);

  // 3. Fetch weather data for the month
  const weatherURL = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=temperature_2m_max,temperature_2m_min&start_date=${start}&end_date=${end}&timezone=auto`;
  const weatherRes = await fetch(weatherURL);
  const weatherData = await weatherRes.json();

  const labels = weatherData.daily.time;
  const maxTemps = weatherData.daily.temperature_2m_max;
  const minTemps = weatherData.daily.temperature_2m_min;

  // 4. Draw or update chart
  const ctx = document.getElementById('weatherChart').getContext('2d');
  if (chart) chart.destroy();

  chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Max Temp (°C)',
          data: maxTemps,
          borderColor: 'rgba(255, 99, 132, 1)',
          backgroundColor: 'rgba(255, 99, 132, 0.2)',
          tension: 0.3,
          pointRadius: 3,
          pointHoverRadius: 6
        },
        {
          label: 'Min Temp (°C)',
          data: minTemps,
          borderColor: 'rgba(54, 162, 235, 1)',
          backgroundColor: 'rgba(54, 162, 235, 0.2)',
          tension: 0.3,
          pointRadius: 3,
          pointHoverRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: 'white' }
        },
        title: {
          display: true,
          text: `Monthly Temperature - ${name}, ${country}`,
          color: 'white',
          font: {
            size: 20
          }
        },
        tooltip: {
          callbacks: {
            label: ctx => `${ctx.dataset.label}: ${ctx.raw}°C`
          }
        }
      },
      scales: {
        x: {
          ticks: { color: 'white' },
          title: { display: true, text: 'Date', color: 'white' }
        },
        y: {
          ticks: { color: 'white' },
          title: { display: true, text: 'Temperature (°C)', color: 'white' }
        }
      }
    }
  });
}
