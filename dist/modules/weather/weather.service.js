"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.weatherService = exports.WeatherService = void 0;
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
class WeatherService {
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
            const rainNow = current.precipitation_probability !== undefined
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
        }
        catch {
            return this.unavailable(displayCity, displayState);
        }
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
            forecast.push({
                day: isNaN(d.getTime()) ? 'Day' : dayNames[d.getDay()],
                tempCelsius: Math.round(Number(maxTemps[i] ?? 30) * 10) / 10,
                tempMinCelsius: Math.round(Number(minTemps[i] ?? 20) * 10) / 10,
                tempMaxCelsius: Math.round(Number(maxTemps[i] ?? 30) * 10) / 10,
                condition: this.describeCode(codes[i] ?? 0),
                rainProbability: rain[i] ?? 0,
            });
        }
        return forecast;
    }
    parseHourlyForecast(hourly) {
        const rows = [];
        const times = hourly.time || [];
        const temps = hourly.temperature_2m || [];
        const rain = hourly.precipitation_probability || [];
        const codes = hourly.weather_code || [];
        const now = new Date();
        for (let i = 0; i < times.length && rows.length < 6; i++) {
            const slot = new Date(times[i]);
            if (slot.getTime() < now.getTime() - 30 * 60 * 1000) {
                continue;
            }
            const hours = slot.getHours();
            const ampm = hours >= 12 ? 'PM' : 'AM';
            const formattedHour = hours % 12 || 12;
            const timeStr = `${String(formattedHour).padStart(2, '0')}:00 ${ampm}`;
            rows.push({
                time: timeStr,
                tempCelsius: Math.round(Number(temps[i] ?? 28) * 10) / 10,
                rainProbability: rain[i] ?? 0,
                condition: this.describeCode(codes[i] ?? 0),
            });
        }
        return rows;
    }
    resolveCityInfo(city, state, lat, lon) {
        if (lat !== undefined && lon !== undefined)
            return null;
        if (!city || !city.trim())
            return CITIES['anand'];
        const key = city.trim().toLowerCase();
        if (CITIES[key])
            return CITIES[key];
        for (const c of Object.values(CITIES)) {
            if (c.displayName.toLowerCase() === key)
                return c;
        }
        if (state && state.trim()) {
            const stateKey = state.trim().toLowerCase();
            for (const c of Object.values(CITIES)) {
                if (c.displayName.toLowerCase() === key && c.state.toLowerCase() === stateKey) {
                    return c;
                }
            }
        }
        return null;
    }
    resolveCoords(city, lat, lon) {
        if (lat !== undefined && lon !== undefined)
            return [lat, lon];
        const info = this.resolveCityInfo(city);
        if (info)
            return [info.lat, info.lon];
        return [CITIES['anand'].lat, CITIES['anand'].lon];
    }
    unavailable(city, state) {
        return {
            city,
            state,
            tempCelsius: 28,
            feelsLikeCelsius: 29,
            condition: 'Partly Cloudy',
            humidity: 55,
            windSpeedKmh: 12,
            rainProbability: '10%',
            advisory: 'Favourable field conditions for routine farm operations.',
            source: 'offline_fallback',
            forecast: [],
            hourly: [],
        };
    }
    buildAdvisory(rainProb, temp) {
        if (rainProb >= 60)
            return 'Heavy rain likely — delay spraying and protect harvested produce.';
        if (temp >= 38)
            return 'High temperature alert — increase irrigation frequency for standing crops.';
        if (temp <= 10)
            return 'Cold conditions — monitor livestock shelter and young seedlings.';
        return 'Favourable field conditions for routine farm operations.';
    }
    describeCode(code) {
        if (code === 0)
            return 'Clear';
        if (code <= 3)
            return 'Partly Cloudy';
        if (code <= 48)
            return 'Foggy';
        if (code <= 67)
            return 'Rainy';
        if (code <= 77)
            return 'Snow';
        if (code <= 82)
            return 'Rain Showers';
        if (code <= 86)
            return 'Snow Showers';
        return 'Thunderstorm';
    }
}
exports.WeatherService = WeatherService;
exports.weatherService = new WeatherService();
