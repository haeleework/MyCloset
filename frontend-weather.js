import {cityName} from './user-settings.js';

const timeFormat = new Intl.DateTimeFormat('ko-KR', {timeZone:'Asia/Seoul', hour:'numeric', minute:'numeric'});
const updateFormat = new Intl.DateTimeFormat('ko-KR', {timeZone:'Asia/Seoul', month:'long', day:'numeric', hour:'numeric', minute:'numeric'});

export function weatherForDisplay(response, localWeather) {
  if (!response) return localWeather;
  const w = response.weather;
  if (!Number.isFinite(w?.temperatureMin) || !Number.isFinite(w.temperatureMax)) return null;
  const forecasts = w.forecasts ?? [];
  return {
    ...w, min:w.temperatureMin, max:w.temperatureMax,
    source:({manual:'직접 입력',example:'예시 날씨',observation:'추천에 사용한 기상청 관측'})[w.kind] ?? '추천에 사용한 기상청 예보',
    place:forecasts.map(f => cityName(f.placeId)).join(' · ') || ({manual:'오늘의 날씨',example:'체험 옷장'})[w.kind] || '추천 서버',
  };
}

export function displayWeather(container, weather) {
  container.replaceChildren();
  function line(text, className='small-text') {
    const p = container.ownerDocument.createElement('p');
    p.className = className;
    p.textContent = text;
    container.append(p);
  }
  if (!weather) { line('오늘 날씨가 아직 확인되지 않았어요.'); return; }
  function details(forecast) {
    const parts = [];
    if (forecast.stale) parts.push('이전 예보');
    if (forecast.base?.base_time) parts.push('발표 '+Number(forecast.base.base_time.slice(0,2))+'시');
    if (Number.isFinite(Date.parse(forecast.fetchedAt))) parts.push('확인 '+timeFormat.format(new Date(forecast.fetchedAt)));
    if (Number.isFinite(forecast.rain)) parts.push('강수 확률 '+forecast.rain+'%');
    return parts;
  }
  if (weather.rangeKind === 'forecast-hours') line('조회된 예보: '+weather.fromHour+'~'+weather.throughHour+'시 기온 범위');
  line(Math.round(weather.min)+'° — '+Math.round(weather.max)+'°', 'weather-value');
  line([weather.place || '직접 입력', weather.source, ...details(weather)].join(' · '));
  for (const f of weather.forecasts ?? []) {
    const parts = [cityName(f.placeId), Math.round(f.min)+'°~'+Math.round(f.max)+'°', ...details(f)];
    if (f.rangeKind === 'forecast-hours') parts.push(f.fromHour+'~'+f.throughHour+'시 예보');
    if (!Number.isFinite(f.rain)) parts.push('강수 확률 미확인');
    line(parts.join(' · '));
  }
  if (weather.missingPlaces?.length) line(weather.missingPlaces.join(' · ')+' 예보는 미확인이에요. 준비사항은 확인된 지역만 기준으로 계산했어요.', 'warning');
  if (Number.isFinite(Date.parse(weather.nextUpdateAt))) line('다음 예보 갱신: '+updateFormat.format(new Date(weather.nextUpdateAt))+' 이후');
}
