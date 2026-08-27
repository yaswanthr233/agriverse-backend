import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { weatherService } from '../../src/modules/weather/weather.service';

describe('Weather Service & Locations', () => {
  test('returns 16 supported agricultural locations across India', () => {
    const locations = weatherService.getSupportedLocations();
    assert.equal(locations.length, 16);

    const anand = locations.find((l) => l.city === 'Anand');
    assert.ok(anand);
    assert.equal(anand?.state, 'Gujarat');
    assert.equal(anand?.label, 'Anand, Gujarat');
  });

  test('generates valid fallback weather when offline', async () => {
    const weather = await weatherService.getWeather('Anand', 'Gujarat');
    assert.ok(weather);
    assert.equal(weather.city, 'Anand');
    assert.equal(weather.state, 'Gujarat');
    assert.ok(typeof weather.tempCelsius === 'number');
    assert.ok(typeof weather.advisory === 'string');
    assert.ok(weather.rainProbability.includes('%'));
  });
});
