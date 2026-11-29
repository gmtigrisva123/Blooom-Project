/**
 * The four kinds of note a workspace holds, and what each one is weighed on.
 *
 * A note is never scored as "good" or "bad" writing. Each kind asks four plain
 * questions about how ready the note is to act on; the answers (0–100 each)
 * average into one "Độ sáng tỏ" score. The same list drives the editor, the AI
 * prompt and the diagnostic cards, so the model can never invent a criterion
 * the interface does not know how to show.
 */

export const KIND_IDS = ['ke-hoach', 'quyet-dinh', 'dieu-dang-lo', 'thoi-quen'] as const;
export type KindId = (typeof KIND_IDS)[number];

export interface Criterion {
  id: string;
  /** Short name on the card, two to five words. */
  label: string;
  /** The question this criterion answers, shown when the card is opened. */
  question: string;
}

export interface KindTool {
  /** Path of a Blooom instrument on the public site. */
  id: string;
  label: string;
}

export interface Kind {
  id: KindId;
  label: string;
  /** One line under the label in pickers. */
  hint: string;
  /** Placeholder of an empty note of this kind. */
  prompt: string;
  /** Colour token suffix: var(--k-<tone>). */
  tone: 'sky' | 'gold' | 'mint' | 'peach';
  criteria: readonly [Criterion, Criterion, Criterion, Criterion];
  /** A ready-made note a newcomer can open with one click and then edit. */
  sample: { title: string; content: string };
  tools: readonly KindTool[];
}

export const KINDS: readonly Kind[] = [
  {
    id: 'ke-hoach',
    label: 'Kế hoạch',
    hint: 'Một việc bạn định làm',
    prompt: 'Bạn định làm gì, khi nào, cần chuẩn bị những gì?',
    tone: 'sky',
    criteria: [
      {
        id: 'dich-den',
        label: 'Rõ đích đến',
        question: 'Đọc xong có biết bạn muốn đạt được điều gì không?'
      },
      {
        id: 'buoc-di',
        label: 'Có bước cụ thể',
        question: 'Có việc nào làm được ngay hôm nay hoặc ngày mai không?'
      },
      {
        id: 'vua-suc',
        label: 'Vừa sức',
        question: 'Khối lượng này có hợp với thời gian và sức của bạn không?'
      },
      {
        id: 'du-phong',
        label: 'Lường trước trục trặc',
        question: 'Nếu có chuyện không như ý thì đã có cách xoay chưa?'
      }
    ],
    sample: {
      title: 'Về thăm bố mẹ cuối tháng này',
      content:
        'Đã gần ba tháng mình chưa về nhà. Cuối tháng này công ty không có đợt chạy dự án nên chắc sẽ rảnh hơn.\n\n' +
        'Mình định về hai ngày cuối tuần, đi xe khách tối thứ Sáu. Muốn đưa mẹ đi khám lại cái khớp gối, và sửa giúp bố cái máy bơm.\n\n' +
        'Chưa đặt vé, cũng chưa hỏi bố mẹ hôm đó có ở nhà không. Nếu sếp gọi làm thêm thứ Bảy thì chắc lại phải hoãn.'
    },
    tools: [
      { id: 'con-bao-nhieu', label: 'Còn bao nhiêu lần' },
      { id: 'troi', label: 'Trời hôm nay' }
    ]
  },
  {
    id: 'quyet-dinh',
    label: 'Quyết định',
    hint: 'Một lựa chọn bạn đang cân nhắc',
    prompt: 'Bạn đang phân vân giữa những gì? Điều gì khiến bạn chưa chốt được?',
    tone: 'gold',
    criteria: [
      {
        id: 'nhu-cau',
        label: 'Rõ điều mình cần',
        question: 'Bạn đã nói rõ vì sao mình cần điều này chưa?'
      },
      {
        id: 'lua-chon',
        label: 'Đủ lựa chọn',
        question: 'Các phương án khác đã được đặt lên bàn cân chưa?'
      },
      {
        id: 'cai-gia',
        label: 'Thấy hết cái giá',
        question: 'Tiền, thời gian và công sức phải bỏ ra đã được tính đủ chưa?'
      },
      {
        id: 'duong-lui',
        label: 'Có đường lui',
        question: 'Nếu chọn sai thì có sửa lại được không, và mất bao nhiêu?'
      }
    ],
    sample: {
      title: 'Có nên đổi sang chiếc điện thoại 28 triệu?',
      content:
        'Máy mình đang dùng đã ba năm, pin chỉ còn trụ được nửa ngày và chụp ảnh buổi tối khá mờ. Mẫu mới giá 28 triệu, trả góp 12 tháng không lãi.\n\n' +
        'Lương mình 18 triệu một tháng, tiền nhà và ăn uống hết khoảng 11 triệu. Mình thích cái máy này lắm, đồng nghiệp ai cũng khen.\n\n' +
        'Thật ra thay pin máy cũ chỉ mất khoảng 900 nghìn. Nhưng mình sợ thay xong máy vẫn chậm.'
    },
    tools: [{ id: 'gia-that', label: 'Giá thật' }]
  },
  {
    id: 'dieu-dang-lo',
    label: 'Điều đang lo',
    hint: 'Những suy nghĩ đang quẩn trong đầu',
    prompt: 'Cứ viết hết ra, lộn xộn cũng được. Điều gì đang làm bạn bận lòng?',
    tone: 'mint',
    criteria: [
      {
        id: 'goi-ten',
        label: 'Gọi được tên nỗi lo',
        question: 'Bạn đã nói rõ mình đang lo chính xác điều gì chưa?'
      },
      {
        id: 'trong-tam-tay',
        label: 'Thấy phần trong tầm tay',
        question: 'Phần nào bạn tự làm được đã được tách riêng ra chưa?'
      },
      {
        id: 'buong',
        label: 'Biết điều cần buông',
        question: 'Phần nằm ngoài khả năng của bạn đã được gọi tên chưa?'
      },
      {
        id: 'buoc-dau',
        label: 'Có bước nhỏ đầu tiên',
        question: 'Có một việc rất nhỏ nào để bắt đầu ngay không?'
      }
    ],
    sample: {
      title: 'Mớ suy nghĩ lúc nửa đêm',
      content:
        'Tuần sau phải thuyết trình trước cả phòng mà slide mới xong một nửa. Cứ nghĩ tới cảnh đứng nói mà quên ý là tim đập nhanh.\n\n' +
        'Mẹ nhắn hỏi Tết có về không, mình chưa trả lời vì chưa biết lịch nghỉ.\n\n' +
        'Tháng này tiêu lố mất hai triệu. Hình như mình làm gì cũng dở dang. Bạn cùng nhóm có vẻ không hài lòng với phần việc của mình, nhưng cũng chưa ai nói thẳng.'
    },
    tools: [
      { id: 'go-roi', label: 'Gỡ rối' },
      { id: 'tho', label: 'Thở' }
    ]
  },
  {
    id: 'thoi-quen',
    label: 'Thói quen',
    hint: 'Một nếp bạn muốn giữ hoặc muốn bỏ',
    prompt: 'Bạn muốn tập hoặc bỏ điều gì? Hiện giờ một ngày của bạn đang diễn ra thế nào?',
    tone: 'peach',
    criteria: [
      {
        id: 'cu-the',
        label: 'Cụ thể',
        question: 'Thói quen này đã rõ làm gì, lúc nào, ở đâu chưa?'
      },
      {
        id: 'de-bat-dau',
        label: 'Dễ bắt đầu',
        question: 'Phiên bản nhỏ nhất có làm xong trong vài phút không?'
      },
      {
        id: 'diem-neo',
        label: 'Có điểm neo',
        question: 'Nó có gắn vào một việc bạn vốn làm mỗi ngày không?'
      },
      {
        id: 'ngay-xau',
        label: 'Chịu được ngày xấu',
        question: 'Hôm mệt hoặc bận thì bạn sẽ làm gì thay thế?'
      }
    ],
    sample: {
      title: 'Ngủ trước 11 giờ đêm',
      content:
        'Dạo này toàn 1 giờ sáng mới ngủ, 7 giờ dậy rất mệt. Mình muốn tập ngủ trước 11 giờ.\n\n' +
        'Buổi tối mình hay nằm lướt điện thoại trên giường, định xem mười phút mà thành cả tiếng. Khoảng 4 giờ chiều mình thường uống thêm một ly cà phê sữa cho tỉnh.\n\n' +
        'Kế hoạch là từ mai cố gắng đi ngủ sớm hơn.'
    },
    tools: [{ id: 'dem-nay', label: 'Đêm nay' }]
  }
];

const BY_ID = new Map<string, Kind>(KINDS.map((k) => [k.id, k]));

export function isKindId(value: unknown): value is KindId {
  return typeof value === 'string' && BY_ID.has(value);
}

export function kindOf(id: KindId): Kind {
  const kind = BY_ID.get(id);
  if (!kind) throw new Error(`Unknown kind: ${id}`);
  return kind;
}

export function criterionOf(kind: KindId, criterionId: string): Criterion | undefined {
  return kindOf(kind).criteria.find((c) => c.id === criterionId);
}

/** Limits enforced by both the editor and the API. */
export const LIMITS = {
  title: 140,
  content: 12_000,
  task: 240,
  name: 60,
  workspaceName: 48,
  /** A note shorter than this has nothing for the AI to weigh yet. */
  minContentForReview: 40
} as const;
