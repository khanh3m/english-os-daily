// Sổ theo dõi chạy ngầm: node tools/ledger.js <ngày_bắt_đầu> <số_ngày> [thư_mục]
// Chỉ tính lượt do LỊCH kích hoạt; lượt bấm tay không được tính là đạt.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { addDays, vnDate } from '../src/util.js';

export function ledger(reports, from, days, now = new Date()) {
  const rows = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(from, i); if (date > vnDate(now)) break;
    const mine = reports.filter((r) => r.date === date && r.trigger === 'schedule');
    const ok = mine.filter((r) => r.status === 'published').sort((a, b) => a.startedAt.localeCompare(b.startedAt))[0];
    // Hạn 21:30 giờ Việt Nam; mỗi lượt mất khoảng 1,5 phút nên phải bắt đầu trước 21:25.
    const onTime = !!ok && ok.startedAt < `${date}T14:25:00.000Z`;
    rows.push({ date, onTime, startedAt: ok?.startedAt ?? null, runs: mine.length, items: ok?.items ?? 0, dead: ok?.deadLinks.length ?? 0, blocked: [...new Set((ok?.feeds ?? []).filter((f) => !f.ok).map((f) => f.source))] });
  }
  const items = rows.reduce((a, r) => a + r.items, 0), dead = rows.reduce((a, r) => a + r.dead, 0);
  return { rows, days: rows.length, onTime: rows.filter((r) => r.onTime).length, deadRate: items + dead ? Math.round(dead / (items + dead) * 1000) / 10 : null };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const [from, days, dir = 'data'] = process.argv.slice(2);
  const reports = readdirSync(join(dir, 'reports')).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(dir, 'reports', f), 'utf8')));
  const r = ledger(reports, from, Number(days)); console.table(r.rows.map((x) => ({ ...x, blocked: x.blocked.join(' ') })));
  console.log(`Đúng hạn ${r.onTime}/${r.days} ngày · link hỏng ${r.deadRate ?? '—'}%`);
}
