import { env } from '../config/env.js';

const CITIES = {
  anand: { lat: 22.5645, lon: 72.9289, state: 'Gujarat', displayName: 'Anand' },
  ahmedabad: { lat: 23.0225, lon: 72.5714, state: 'Gujarat', displayName: 'Ahmedabad' },
  surat: { lat: 21.1702, lon: 72.8311, state: 'Gujarat', displayName: 'Surat' },
  vadodara: { lat: 22.3072, lon: 73.1812, state: 'Gujarat', displayName: 'Vadodara' },
  rajkot: { lat: 22.3039, lon: 70.8022, state: 'Gujarat', displayName: 'Rajkot' },
  mumbai: { lat: 19.076, lon: 72.8777, state: 'Maharashtra', displayName: 'Mumbai' },
  pune: { lat: 18.5204, lon: 73.8567, state: 'Maharashtra', displayName: 'Pune' },
  nagpur: { lat: 21.1458, lon: 79.0882, state: 'Maharashtra', displayName: 'Nagpur' },
  delhi: { lat: 28.6139, lon: 77.209, state: 'Delhi', displayName: 'Delhi' },
  lucknow: { lat: 26.8467, lon: 80.9462, state: 'Uttar Pradesh', displayName: 'Lucknow' },
  hyderabad: { lat: 17.385, lon: 78.4867, state: 'Telangana', displayName: 'Hyderabad' },
  bengaluru: { lat: 12.9716, lon: 77.5946, state: 'Karnataka', displayName: 'Bengaluru' },
  chennai: { lat: 13.0827, lon: 80.2707, state: 'Tamil Nadu', displayName: 'Chennai' },
  kolkata: { lat: 22.5726, lon: 88.3639, state: 'West Bengal', displayName: 'Kolkata' },
  indore: { lat: 22.7196, lon: 75.8577, state: 'Madhya Pradesh', displayName: 'Indore' },
  jaipur: { lat: 26.9124, lon: 75.7873, state: 'Rajasthan', displayName: 'Jaipur' },
};

export class WeatherService {
  getSupportedLocations() {
    return Object.values(CITIES).map((c) => ({
      city: c.displayName,
      state: c.state,
      label: `${c.displayName}, ${c.state}`,
    }));
  }

  async getWeather(city, state, lat, lon) {
    const cityInfo = this.resolveCityInfo(city, state, lat, lon);
    const coords = cityInfo ? [cityInfo.lat, cityInfo.lon] : this.resolveCoords(city, lat, lon);

    const displayCity = cityInfo ? cityInfo.displayName : city?.trim() || 'Anand';
    const displayState = cityInfo ? cityInfo.state : state?.trim() || 'Gujarat';

    // 1. If OPENWEATHER_API_KEY is available, try OpenWeather API
    if (env.OPENWEATHER_API_KEY) {
      try {
        const owResult = await this.fetchFromOpenWeather(coords[0], coords[1], displayCity, displayState);
        if (owResult) return owResult;
      } catch (err) {
        console.warn('[weather] OpenWeather API call failed, falling back to Open-Meteo:', err.message);
      }
    }

    // 2. Open-Meteo Free Global Model
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords[0]}&longitude=${coords[1]}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation_probability&hourly=temperature_2m,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=7`;

      const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!response.ok) {
        return this.unavailable(displayCity, displayState);
      }

      const root = await response.json();
      const current = root.current || {};
      const daily = root.daily || {};
      const hourly = root.hourly || {};

      const forecast = this.parseDailyForecast(daily);
      const hourlyForecast = this.parseHourlyForecast(hourly);

      const code = current.weather_code ?? 0;
      const temp = current.temperature_2m ?? 28;
      const humidity = current.relative_humidity_2m ?? 60;
      const wind = current.wind_speed_10m ?? 10;
      const rainNow =
        current.precipitation_probability !== undefined
          ? current.precipitation_probability
          : forecast.length > 0
          ? forecast[0].rainProbability
          : 0;

      return {
        city: displayCity,
        state: displayState,
        tempCelsius: Math.round(temp * 10) / 10,
        feelsLikeCelsius: Math.round((current.apparent_temperature ?? temp) * 10) / 10,
        condition: this.describeCode(code),
        humidity,
        windSpeedKmh: Math.round(wind * 10) / 10,
        rainProbability: `${rainNow}%`,
        advisory: this.buildAdvisory(rainNow, temp),
        source: 'Open-Meteo',
        forecast,
        hourly: hourlyForecast,
      };
    } catch {
      return this.unavailable(displayCity, displayState);
    }
  }

  async fetchFromOpenWeather(lat, lon, city, state) {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${env.OPENWEATHER_API_KEY}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;

    const data = await res.json();
    const temp = data.main?.temp ?? 28;
    const feelsLike = data.main?.feels_like ?? temp;
    const humidity = data.main?.humidity ?? 60;
    const windKmh = Math.round(((data.wind?.speed ?? 3) * 3.6) * 10) / 10;
    const condition = data.weather?.[0]?.main || 'Clear Sky';
    const rainChance = (data.rain?.['1h'] || data.rain?.['3h']) ? 75 : (data.clouds?.all > 70 ? 40 : 10);

    return {
      city,
      state,
      tempCelsius: Math.round(temp * 10) / 10,
      feelsLikeCelsius: Math.round(feelsLike * 10) / 10,
      condition,
      humidity,
      windSpeedKmh: windKmh,
      rainProbability: `${rainChance}%`,
      advisory: this.buildAdvisory(rainChance, temp),
      source: 'OpenWeather',
      forecast: [],
      hourly: [],
    };
  }

  parseDailyForecast(daily) {
    const forecast = [];
    const dates = daily.time || [];
    const maxTemps = daily.temperature_2m_max || [];
    const minTemps = daily.temperature_2m_min || [];
    const rain = daily.precipitation_probability_max || [];
    const codes = daily.weather_code || [];

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 0; i < dates.length && i < 7; i++) {
      const d = new Date(dates[i]);
      const dayLabel = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : dayNames[d.getDay()];
      forecast.push({
        day: dayLabel,
        date: dates[i],
        highCelsius: Math.round(maxTemps[i] ?? 30),
        lowCelsius: Math.round(minTemps[i] ?? 20),
        condition: this.describeCode(codes[i] ?? 0),
        rainProbability: rain[i] ?? 0,
      });
    }

    return forecast;
  }

  parseHourlyForecast(hourly) {
    const hourlyForecast = [];
    const times = hourly.time || [];
    const temps = hourly.temperature_2m || [];
    const rain = hourly.precipitation_probability || [];
    const codes = hourly.weather_code || [];

    for (let i = 0; i < times.length && i < 24; i++) {
      const hourStr = times[i].split('T')[1]?.substring(0, 5) || times[i];
      hourlyForecast.push({
        time: hourStr,
        tempCelsius: Math.round((temps[i] ?? 28) * 10) / 10,
        condition: this.describeCode(codes[i] ?? 0),
        rainProbability: rain[i] ?? 0,
      });
    }

    return hourlyForecast;
  }

  resolveCityInfo(city, _state, lat, lon) {
    if (lat !== undefined && lon !== undefined) {
      return null;
    }
    if (!city) return CITIES.anand;
    const norm = city.trim().toLowerCase();
    return CITIES[norm] || null;
  }

  resolveCoords(city, lat, lon) {
    if (lat !== undefined && lon !== undefined) {
      return [lat, lon];
    }
    if (city) {
      const norm = city.trim().toLowerCase();
      if (CITIES[norm]) {
        return [CITIES[norm].lat, CITIES[norm].lon];
      }
    }
    return [22.5645, 72.9289]; // Default: Anand, Gujarat
  }

  describeCode(code) {
    if (code === 0) return 'Clear Sky';
    if (code === 1 || code === 2) return 'Partly Cloudy';
    if (code === 3) return 'Overcast';
    if (code >= 45 && code <= 48) return 'Foggy';
    if (code >= 51 && code <= 55) return 'Drizzle';
    if (code >= 61 && code <= 65) return 'Rainy';
    if (code >= 71 && code <= 75) return 'Snow';
    if (code >= 80 && code <= 82) return 'Rain Showers';
    if (code >= 95) return 'Thunderstorm';
    return 'Partly Cloudy';
  }

  buildAdvisory(rainChance, temp) {
    if (rainChance >= 60) {
      return 'High chance of rainfall expected. Postpone fertilizer application, pesticide spraying, and harvesting. Ensure clear field drainage.';
    }
    if (rainChance >= 30) {
      return 'Moderate chance of light showers. Plan irrigation cautiously based on current soil moisture levels.';
    }
    if (temp >= 38) {
      return 'High temperatures forecasted. Provide evening irrigation and ensure shade/cooling for livestock.';
    }
    return 'Weather conditions are favorable for regular field operations and intercultural management.';
  }

  unavailable(city, state) {
    return {
      city,
      state,
      tempCelsius: 28,
      feelsLikeCelsius: 29,
      condition: 'Partly Cloudy',
      humidity: 62,
      windSpeedKmh: 12,
      rainProbability: '10%',
      advisory: 'Weather conditions are favorable for regular field operations and intercultural management.',
      source: 'Open-Meteo (Offline Estimate)',
      forecast: [],
      hourly: [],
    };
  }
}

export const weatherService = new WeatherService();
