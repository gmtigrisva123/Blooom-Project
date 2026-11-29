/**
 * The six instruments, in the order a day meets them. This list drives the
 * landing chapters, the menu, the day rail, the finale index and the rooms.
 *
 * `hour` is when the instrument is most useful (its chapter is centred on
 * it); `range` is the stretch of sky hours its chapter scrolls through;
 * `window` is the span of the real day in which the hero suggests it;
 * `sky` is the hour the sky shows while its room is open ('live' = now).
 */
export const INSTRUMENTS = [
  {
    id: 'troi',
    range: [7.4, 10.8],
    title: 'Trời hôm nay',
    time: '06:30',
    hour: 6.5,
    window: [4.5, 10],
    sky: 'live',
    accent: '#8be0ff',
    core: '#0d4766',
    tagline:
      'Giờ nào không khí sạch, nắng dịu và trời không mưa để chạy bộ, mở cửa sổ hay phơi đồ.',
    problem: 'Bụi mịn, nắng gắt, mưa bất chợt'
  },
  {
    id: 'gia-that',
    range: [10.8, 14.2],
    title: 'Giá thật',
    time: '12:30',
    hour: 12.5,
    window: [10, 14],
    sky: 12.7,
    accent: '#ffd166',
    core: '#6b4a00',
    tagline:
      'Mọi mức giá quy ra giờ làm việc của chính bạn. Soát luôn các gói đăng ký đang âm thầm trừ tiền.',
    problem: 'Tiền đi nhanh hơn ta tưởng'
  },
  {
    id: 'tho',
    range: [14.2, 17.0],
    title: 'Thở',
    time: '15:00',
    hour: 15,
    window: [14, 18],
    sky: 19.65,
    accent: '#7ef0d4',
    core: '#0b4f5c',
    tagline:
      'Một đến năm phút thở có hướng dẫn để hạ nhịp tim trước cuộc họp, buổi thi hay khi lòng rối.',
    problem: 'Căng thẳng giữa ngày'
  },
  {
    id: 'con-bao-nhieu',
    range: [17.0, 19.9],
    title: 'Còn bao nhiêu lần',
    time: '19:00',
    hour: 19,
    window: [18, 20.5],
    sky: 18.15,
    accent: '#ffad8f',
    core: '#6a2f1c',
    tagline:
      'Số ngày còn lại bên bố mẹ và người thương, theo nhịp về thăm hiện tại — và cách để nó dài thêm.',
    problem: 'Bố mẹ già đi khi ta bận'
  },
  {
    id: 'go-roi',
    range: [19.9, 22.9],
    title: 'Gỡ rối',
    time: '22:30',
    hour: 22.5,
    window: [20.5, 23],
    sky: 22.4,
    accent: '#c7b6ff',
    core: '#2e2366',
    tagline:
      'Trút hết suy nghĩ ra, tách việc làm được khỏi điều cần buông, để đầu óc được nghỉ trước khi ngủ.',
    problem: 'Đầu óc không chịu tắt'
  },
  {
    id: 'dem-nay',
    range: [22.9, 23.96],
    title: 'Đêm nay',
    time: '23:30',
    hour: 23.5,
    window: [23, 4.5],
    sky: 23.6,
    accent: '#a9c1ff',
    core: '#1a2a66',
    tagline:
      'Lượng caffeine còn trong người lúc đi ngủ, và giờ ngủ, giờ dậy khớp với chu kỳ giấc ngủ.',
    problem: 'Ngủ đủ mà dậy vẫn mệt'
  }
];

export const byId = (id) => INSTRUMENTS.find((i) => i.id === id);

/** The instrument whose window contains the given hour of the real day. */
export function suggestionFor(hour) {
  return (
    INSTRUMENTS.find(({ window: [a, b] }) =>
      a < b ? hour >= a && hour < b : hour >= a || hour < b
    ) ?? INSTRUMENTS[0]
  );
}
