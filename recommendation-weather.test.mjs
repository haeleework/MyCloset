import test from 'node:test';
import assert from 'node:assert/strict';
import {createSavedWeatherProvider,normalizeRecommendationWeather,weatherSummary,normalizeObservation,collectObservation,createObservationProvider} from './recommendation-weather.mjs';
import {normalizeForecast} from './weather.mjs';
test('legacy forecast and contract temperatures remain equivalent and labeled forecast',()=>{assert.equal(normalizeRecommendationWeather({temperatureMin:10,temperatureMax:22}).min,10);assert.equal(weatherSummary({min:10,max:22,cacheSource:'saved'}).kind,'forecast');assert.equal(weatherSummary({min:10,max:22,cacheSource:'saved'}).cached,true);assert.equal(weatherSummary({min:10,max:22}).humidity,null);});
test('saved provider reads requested regions and event region without refresh or collector',async()=>{const reads=[];const store={saved:async place=>{reads.push(place.id);return {placeId:place.id,place:place.name,min:10,max:20,hourly:[{hour:8,temp:10,humidity:70}],cacheSource:'saved'};},refresh:()=>assert.fail('no refresh')};const result=await createSavedWeatherProvider({store})({profile:{locationIds:['seoul']},context:{events:[{location:'부산'}]}});assert.deepEqual(reads,['seoul','busan']);assert.equal(result.summary.humidity,70);assert.equal(result.timingsMs.weatherProvider,null);assert.equal(result.weather.forecasts.length,2);});
test('saved provider survives absent forecasts and makes no implied observation',async()=>{const r=await createSavedWeatherProvider({store:{saved:async()=>{throw Error('NO_SAVED_FORECAST');}}})({profile:{locationId:'seoul'}});assert.equal(r.weather,null);assert.equal(r.summary.kind,'forecast');assert.ok(r.warnings.length);});
test('forecast REH parses humidity in saved hourly values',()=>{const w=normalizeForecast([{fcstDate:'20261008',fcstTime:'1200',category:'TMP',fcstValue:'24'},{fcstDate:'20261008',fcstTime:'1200',category:'REH',fcstValue:'82'}],'2026-10-08');assert.equal(w.hourly[0].humidity,82);});
test('observation normalizes latest T1H/REH only and is distinct from forecast',()=>{const rows=[{baseDate:'20261008',baseTime:'1200',category:'T1H',obsrValue:'25'},{baseDate:'20261008',baseTime:'1300',category:'T1H',obsrValue:'23'},{baseDate:'20261008',baseTime:'1300',category:'REH',obsrValue:'65'}];assert.equal(normalizeObservation(rows).kind,'observation');assert.equal(normalizeObservation(rows).temperature,23);assert.equal(normalizeObservation(rows).humidity,65);});
test('observation API uses injected fetch only and safe errors; no actual network',async()=>{let called=0;const fetched=await collectObservation({id:'seoul',name:'서울',nx:60,ny:127},'synthetic-key',{now:new Date('2026-10-08T03:50:00Z'),fetchImpl:async url=>{called++;const u=new URL(url);assert.equal(u.pathname.endsWith('/getUltraSrtNcst'),true);assert.equal(u.searchParams.get('base_time'),'1200');return {ok:true,json:async()=>({response:{header:{resultCode:'00'},body:{items:{item:[{baseDate:'20261008',baseTime:'1200',category:'T1H',obsrValue:'22'}]}}}})};}});assert.equal(called,1);assert.equal(fetched.kind,'observation');await assert.rejects(collectObservation({nx:60,ny:127},'synthetic-key',{fetchImpl:async()=>{throw Error('secret URL');}}),/KMA_CONNECTION/);});
test('injectable observation has no automatic call before explicit request',async()=>{let called=0;const provider=createObservationProvider({fetchObservation:async()=>{called++;return [{baseDate:'20261008',baseTime:'1200',category:'T1H',obsrValue:20}];}});assert.equal(called,0);const r=await provider({place:'seoul'});assert.equal(called,1);assert.equal(r.observation.kind,'observation');});
test('observation provider accepts real collector normalized response through injected HTTP',async()=>{const provider=createObservationProvider({fetchObservation:({place})=>collectObservation(place,'synthetic',{fetchImpl:async()=>({ok:true,json:async()=>({response:{header:{resultCode:'00'},body:{items:{item:[{baseDate:'20261008',baseTime:'1200',category:'T1H',obsrValue:22}]}}}})})})});const result=await provider({place:{id:'seoul',name:'서울',nx:60,ny:127}});assert.equal(result.observation.temperature,22);assert.equal(result.observation.placeId,'seoul');assert.ok(result.timingsMs.weatherProvider>=0);});

test('직접 입력과 체험 날씨는 선택한 모드·날짜·수치만 사용한다',async()=>{
 const {optionalWeather}=await import('./recommendation-weather.mjs');
 const date='2026-12-10',weather={date,min:5,max:10,fetchedAt:'fake',kind:'observation',forecasts:['fake'],hourly:[{hour:20,temp:6,pty:3,rain:80}]};
 const context={weatherMode:'manual',wardrobeMode:'real',date,weather};
 const manual=optionalWeather(context);
 assert.equal(manual.kind,'manual');
 assert.deepEqual(manual.hourly,[]);
 assert.equal(manual.forecasts,undefined);
 assert.equal(manual.fetchedAt,undefined);
 for(const override of [{weatherMode:'saved'},{date:'2026-12-11'},{weather:{...weather,min:20}},{weatherMode:'example'}])assert.equal(optionalWeather({...context,...override}),null);
 const demo=optionalWeather({...context,wardrobeMode:'demo',weatherMode:'example'});
 assert.deepEqual(demo.hourly,weather.hourly);
});
test('지역별 예보와 미확인 지역은 추천 응답과 사용자 화면에 같은 값으로 전달된다',async()=>{
 const {weatherForDisplay}=await import('./frontend-weather.js');
 const forecasts=[{placeId:'seoul',min:22,max:23,rain:0}];
 const weather=weatherSummary({min:22,max:23,forecasts,missingPlaces:['부산']});
 const display=weatherForDisplay({weather},{place:'부산'});
 assert.match(display.place,/서울/);
 assert.deepEqual(display.missingPlaces,['부산']);
 assert.equal(display.forecasts[0].rain,0);
});
