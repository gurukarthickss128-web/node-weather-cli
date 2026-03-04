#!/usr/bin/env node

/**
 * Node.js Weather CLI App
 * 
 * Usage:
 *   node index.js "New York"
 *   node index.js "London"
 *   node index.js "Tokyo"
 * 
 * Features:
 * - Fetches current weather from Open-Meteo API (free, no authentication required)
 * - Displays temperature and weather condition
 * - Handles errors gracefully
 * 
 * Installation:
 *   npm install
 *   node index.js "CityName"
 * 
 * Requirements:
 * - Node.js 18+ (for native fetch support)
 */

// Get the city name from command-line arguments
const cityName = process.argv[2];

// Check if a city name was provided
if (!cityName) {
  console.error('❌ Error: Please provide a city name');
  console.error('📍 Usage: node index.js "New York"');
  process.exit(1);
}

/**
 * Fetch coordinates for a city using Open-Meteo Geocoding API
 * @param {string} city - The city name to search for
 * @returns {Promise<{latitude: number, longitude: number, name: string}>}
 */
async function getCoordinates(city) {
  try {
    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
    );

    if (!response.ok) {
      throw new Error(`Network error: ${response.status}`);
    }

    const data = await response.json();

    // Check if any results were found
    if (!data.results || data.results.length === 0) {
      throw new Error(`City "${city}" not found. Please check the spelling and try again.`);
    }

    const location = data.results[0];
    return {
      latitude: location.latitude,
      longitude: location.longitude,
      name: location.name,
      country: location.country || 'Unknown'
    };
  } catch (error) {
    if (error.message.includes('not found')) {
      throw error;
    }
    throw new Error(`Failed to fetch city data: ${error.message}`);
  }
}

/**
 * Fetch weather data from Open-Meteo API
 * @param {number} latitude - City latitude
 * @param {number} longitude - City longitude
 * @returns {Promise<{temperature: number, description: string}>}
 */
async function getWeather(latitude, longitude) {
  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,relative_humidity_2m&temperature_unit=celsius`
    );

    if (!response.ok) {
      throw new Error(`Network error: ${response.status}`);
    }

    const data = await response.json();

    // Extract current weather data
    const current = data.current;
    if (!current) {
      throw new Error('Invalid API response: no weather data returned');
    }

    return {
      temperature: current.temperature_2m,
      weatherCode: current.weather_code,
      humidity: current.relative_humidity_2m,
      description: weatherCodeToDescription(current.weather_code)
    };
  } catch (error) {
    throw new Error(`Failed to fetch weather data: ${error.message}`);
  }
}

/**
 * Convert WMO weather code to a human-readable description
 * @param {number} code - WMO weather code
 * @returns {string} Weather description
 */
function weatherCodeToDescription(code) {
  const weatherCodes = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Foggy',
    48: 'Foggy',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    80: 'Thunderstorm',
    82: 'Thunderstorm with hail'
  };

  return weatherCodes[code] || 'Unknown conditions';
}

/**
 * Main function to orchestrate the CLI app
 */
async function main() {
  try {
    console.log(`\n🌍 Fetching weather for "${cityName}"...`);

    // Step 1: Get city coordinates
    const location = await getCoordinates(cityName);

    // Step 2: Get weather data
    const weather = await getWeather(location.latitude, location.longitude);

    // Step 3: Display results in a user-friendly format
    console.log(`\n╔════════════════════════════════════════╗`);
    console.log(`║  Weather in ${location.name}, ${location.country.padEnd(location.country.length > 0 ? 12 : 13)}║`);
    console.log(`╠════════════════════════════════════════╣`);
    console.log(`║  🌡️  Temperature: ${weather.temperature}°C${' '.repeat(18 - weather.temperature.toString().length)}║`);
    console.log(`║  🌤️  Condition: ${weather.description.padEnd(20)}║`);
    console.log(`║  💧 Humidity: ${weather.humidity}%${' '.repeat(21 - weather.humidity.toString().length)}║`);
    console.log(`╚════════════════════════════════════════╝\n`);

  } catch (error) {
    console.error(`\n❌ Error: ${error.message}\n`);
    process.exit(1);
  }
}

// Run the application
main();
