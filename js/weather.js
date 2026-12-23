// 天気の取得（Open-Meteo）と、時計の下の表示
import { $, C, log, setText } from './util.js';
import { state, on } from './state.js';
import { drawWeatherIcon } from './weather-icon.js';

export const WEATHER = [
  'clear',
  'partly',
  'cloudy',
  'fog',
  'rain',
  'snow',
  'thunder',
];
let weather = {
  kind: 'clear',
  amount: 0,
  cloud: 0.3,
  wind: 5,
  temp: null,
  known: false,
};
// WMOの天気コードを、種類と強さ（0〜1）に直す
function readWeatherCode(code) {
  const strength = {
    51: 0.2,
    53: 0.3,
    55: 0.4,
    56: 0.3,
    57: 0.4,
    61: 0.35,
    63: 0.6,
    65: 1,
    66: 0.4,
    67: 0.9,
    80: 0.4,
    81: 0.65,
    82: 1,
    71: 0.35,
    73: 0.6,
    75: 1,
    77: 0.4,
    85: 0.4,
    86: 1,
    95: 0.8,
    96: 0.9,
    99: 1,
  };
  const kind =
    code >= 95
      ? 'thunder'
      : (code >= 71 && code <= 77) || code === 85 || code === 86
        ? 'snow'
        : code >= 51
          ? 'rain'
          : code >= 45
            ? 'fog'
            : code === 3
              ? 'cloudy'
              : code === 2
                ? 'partly'
                : 'clear';
  return { kind, amount: strength[code] || 0 };
}
export function currentWeather() {
  const kind = C.weather.force;
  if (!WEATHER.includes(kind)) return weather;
  return {
    kind,
    amount: 0.7,
    cloud: { clear: 0.1, partly: 0.5 }[kind] ?? 1,
    wind: 10,
    temp: weather.temp,
    known: true,
  };
}

export function showWeather() {
  const w = currentWeather(),
    night = state.phase === 'night';
  $('weather').hidden = !(C.weather.showText && w.known);
  setText($('place'), C.weather.place || '');
  setText($('temp'), w.temp === null ? '' : `${Math.round(w.temp) || 0}℃`);
  const name =
    w.kind === 'clear'
      ? night
        ? 'moon'
        : 'sun'
      : w.kind === 'partly' && night
        ? 'partlyN'
        : w.kind;
  drawWeatherIcon($('weather-icon'), name);
}
async function updateWeather() {
  let wait = 15;
  try {
    const query = new URLSearchParams({
      latitude: C.weather.latitude,
      longitude: C.weather.longitude,
      current: 'weather_code,cloud_cover,wind_speed_10m,temperature_2m',
    });
    const res = await fetch(
      'https://api.open-meteo.com/v1/forecast?' + query,
      { signal: AbortSignal.timeout(15000) },
    );
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const now = (await res.json()).current;
    if (
      ![
        now.weather_code,
        now.cloud_cover,
        now.wind_speed_10m,
        now.temperature_2m,
      ].every(Number.isFinite)
    )
      throw new Error('想定外の応答');
    weather = {
      ...readWeatherCode(now.weather_code),
      cloud: now.cloud_cover / 100,
      wind: now.wind_speed_10m,
      temp: now.temperature_2m,
      known: true,
    };
    showWeather();
    log('weather:', weather);
  } catch (e) {
    // 直前の天気のまま続ける
    wait = 3;
    log('天気を取得できない。3分後に再試行:', e);
  }
  setTimeout(updateWeather, wait * 60000);
}

export function startWeather() {
  showWeather();
  on('phase', showWeather); // 晴れのアイコンは、昼は太陽、夜は月
  if (C.weather.enabled) updateWeather();
}
