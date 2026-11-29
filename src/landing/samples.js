import { pm25ToAqi } from '../logic/air.js';

/**
 * The worked examples behind the landing's previews. Nothing here is made
 * up for effect: each preview feeds these numbers through the same functions
 * the real instrument uses (src/logic/), so what the page shows is what the
 * tool would say.
 */

/**
 * A plausible Hanoi winter day, hour by hour: fine dust piles up overnight
 * under the inversion and peaks around dawn, the afternoon clears, the
 * evening fills again. PM2.5 µg/m³, feels-like °C, humidity %, UV index.
 */
const HANOI_WINTER = [
  [74, 19, 82, 0],
  [78, 19, 83, 0],
  [80, 18, 84, 0],
  [82, 18, 85, 0],
  [84, 18, 85, 0],
  [88, 18, 86, 0],
  [92, 18, 86, 0],
  [85, 19, 84, 0.5],
  [70, 21, 78, 1.5],
  [55, 23, 70, 3],
  [42, 25, 62, 4.5],
  [33, 26, 56, 5.5],
  [26, 27, 52, 6],
  [18, 28, 50, 5.5],
  [14, 28, 50, 4.5],
  [12, 27, 52, 3],
  [13, 26, 55, 1.5],
  [16, 24, 60, 0.5],
  [22, 23, 66, 0],
  [35, 22, 70, 0],
  [48, 21, 74, 0],
  [58, 20, 77, 0],
  [65, 20, 79, 0],
  [70, 19, 80, 0]
];

export const sampleDay = () =>
  HANOI_WINTER.map(([pm25, feels, humidity, uv], hour) => ({
    hour,
    temp: feels - 1,
    feels,
    humidity,
    rainProb: 5,
    rain: 0,
    uv,
    wind: 9,
    cloud: 25,
    isDay: hour >= 6 && hour < 17,
    pm25,
    aqi: pm25ToAqi(pm25)
  }));

/** A first job in the city: 12 million a month, 44 hours a week, an hour of commuting a day. */
export const SAMPLE_JOB = { hoursPerWeek: 44, commuteMinutes: 60, daysPerWeek: 5 };

export const SAMPLE_PRICES = [
  { id: 'tea', name: 'Trà sữa', price: 45000 },
  { id: 'shoes', name: 'Đôi giày', price: 1200000 },
  { id: 'phone', name: 'Điện thoại', price: 30000000 }
];

/** Phin coffee in the morning, milk tea mid-afternoon. */
export const SAMPLE_CAFFEINE = [
  { t: 7.5, mg: 200 },
  { t: 15, mg: 100 }
];

export const SAMPLE_WORRIES = [
  'Hạn nộp bài thứ Hai',
  'Tiền nhà tháng này',
  'Câu nói lỡ lời hồi chiều',
  'Nó có giận mình không?'
];
