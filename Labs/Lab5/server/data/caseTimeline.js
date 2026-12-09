// Mốc vụ việc Himass / TanVuu (rules 13.1). Himass và TanVuu là người thật:
// mỗi mốc phải có `source` là link nguồn. Chỉ ghi điều nguồn nói, không kết luận thêm.
// `date` dạng YYYY-MM-DD; null nếu nguồn không nêu ngày.

const VNEXPRESS_URL =
  'https://e.vnexpress.net/news/sports/other-sports/vietnam-s-pubg-players-himass-tanvuu-banned-for-life-over-korean-gamer-s-stream-sniping-accusation-5124104.html';
const VNEXPRESS_TITLE =
  "VnExpress International (24/09/2026): Vietnam's PUBG players Himass, TanVuu banned for life over Korean gamer's stream-sniping accusation";
const ESPORTSGG_URL = 'https://esports.gg/news/pubg/stream-sniping-pubg-ban-himass-tanvuu/';

const caseTimeline = [
  {
    id: 'accusation',
    date: '2026-09-17',
    event:
      'Vụ việc bắt đầu: streamer Hàn Quốc Soopi tố cáo Himass và TanVuu trong một trận đấu tại 2026 PUBG Asia Stars.',
    source: VNEXPRESS_URL,
    sourceTitle: VNEXPRESS_TITLE,
  },
  {
    id: 'day3-cancelled',
    date: null, // nguồn không nêu ngày
    event: 'Day 3 của 2026 PUBG Asia Stars bị huỷ.',
    source: ESPORTSGG_URL,
    sourceTitle: 'esports.gg: Krafton bans Himass and TanVuu for life over PUBG Asia Stars stream sniping',
  },
  {
    id: 'krafton-ban',
    // Bài VnExpress đăng thứ Năm 24/09/2026, ghi KRAFTON ra quyết định "On Wednesday" → 23/09/2026.
    date: '2026-09-23',
    event:
      'KRAFTON công bố ban vĩnh viễn tài khoản PUBG: Battlegrounds của Himass và TanVuu và cấm thi đấu mọi giải đấu chính thức do KRAFTON tổ chức hoặc cấp phép; lý do nêu trong quyết định là stream sniping (theo dõi livestream của đối thủ).',
    source: VNEXPRESS_URL,
    sourceTitle: VNEXPRESS_TITLE,
  },
];

export default caseTimeline;
