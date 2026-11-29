import { lerp, smoothstep } from '../engine/math.js';
import { scroll } from '../engine/scroll.js';
import { AirDemo, airScene } from './demos/AirDemo.jsx';
import { PriceDemo } from './demos/PriceDemo.jsx';
import { BreathDemo } from './demos/BreathDemo.jsx';
import { VisitsDemo } from './demos/VisitsDemo.jsx';
import { UntangleDemo } from './demos/UntangleDemo.jsx';
import { SleepDemo } from './demos/SleepDemo.jsx';

/**
 * Where the sun or moon sits across the frame. On wide screens it goes in
 * the gutter between the copy and the pane; on narrow ones, where the copy
 * runs the full width, it keeps to the right edge.
 */
const body = (x) => (scroll.vw < 900 ? 0.84 : x);

/**
 * The six stops, in the order a day meets them. `hours` is [start, a, b, end]
 * (see dwell() in director.js): the sky holds between a and b while the
 * chapter is read. `sky` frames the shot for centre progress c.
 */
export const CHAPTERS = [
  {
    id: 'troi',
    side: 'left',
    hours: [6.3, 6.45, 6.9, 9.5],
    sky: (c) => ({
      horizon: lerp(0.26, -0.42, smoothstep(0.72, 1, c)),
      bodyX: body(0.5),
      // The air is as thick as the hour picked in the pane says it is.
      haze: airScene.haze * smoothstep(0, 0.2, c) * (1 - smoothstep(0.8, 1, c))
    }),
    title: (
      <>
        Hôm nay, <em>giờ nào</em> thở được?
      </>
    ),
    line: 'Bụi mịn, nắng và mưa theo từng giờ, gom lại thành một khung giờ đẹp để ra ngoài.',
    cta: 'Xem trời hôm nay',
    Demo: AirDemo
  },
  {
    id: 'gia-that',
    side: 'right',
    hours: [9.5, 12.2, 12.8, 13.9],
    sky: () => ({ bodyX: body(0.5), cloud: 0.9 }),
    title: (
      <>
        Món này tốn <em>mấy giờ làm</em>?
      </>
    ),
    line: 'Nhập lương một lần. Từ đó mọi mức giá hiện ra bằng giờ làm việc của chính bạn.',
    cta: 'Quy ra giờ làm',
    Demo: PriceDemo
  },
  {
    id: 'tho',
    side: 'left',
    hours: [13.9, 14.8, 15.3, 16.6],
    sky: (c) => ({
      horizon: lerp(-0.42, 0.26, smoothstep(0.7, 1, c)),
      bodyX: body(0.5),
      cloud: 0.8
    }),
    title: (
      <>
        Một phút để <em>bình tĩnh lại</em>.
      </>
    ),
    line: 'Hít vào hai nhịp, thở ra thật chậm. Vòng tròn dẫn nhịp, bạn chỉ việc thở theo.',
    cta: 'Bắt đầu thở',
    Demo: BreathDemo
  },
  {
    id: 'con-bao-nhieu',
    side: 'right',
    hours: [16.6, 17.6, 18.45, 20.2],
    sky: (c) => ({
      horizon: lerp(0.26, -0.42, smoothstep(0.8, 1, c)),
      bodyX: body(0.5)
    }),
    title: (
      <>
        Còn <em>bao nhiêu lần</em> gặp bố mẹ?
      </>
    ),
    line: 'Tính từ tuổi bố mẹ và số lần bạn về mỗi năm. Con số thường nhỏ hơn ta nghĩ.',
    cta: 'Đếm cho nhà mình',
    Demo: VisitsDemo
  },
  {
    id: 'go-roi',
    side: 'left',
    hours: [20.2, 22.2, 22.7, 23.1],
    sky: () => ({ bodyX: body(0.5), cloud: 0.55 }),
    title: (
      <>
        Đầu còn rối? <em>Trút ra đã.</em>
      </>
    ),
    line: 'Viết hết ra, tách việc làm được khỏi điều cần buông. Đầu nhẹ rồi mới ngủ.',
    cta: 'Gỡ rối đêm nay',
    Demo: UntangleDemo
  },
  {
    id: 'dem-nay',
    side: 'right',
    hours: [23.1, 23.3, 23.7, 23.9],
    sky: (c) => ({
      horizon: lerp(-0.42, 0.34, smoothstep(0.55, 1, c)),
      bodyX: body(0.5),
      cloud: 0.6
    }),
    title: (
      <>
        Ngủ lúc nào để <em>mai dậy khoẻ</em>?
      </>
    ),
    line: 'Chọn giờ phải dậy. Blooom lùi lại theo từng chu kỳ 90 phút và báo lượng caffeine còn trong người.',
    cta: 'Tính giờ ngủ',
    Demo: SleepDemo
  }
];
