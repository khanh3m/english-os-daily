import test from 'node:test';
import assert from 'node:assert/strict';
import { ledger } from '../tools/ledger.js';

const rep = (date, time, o = {}) => ({ date, startedAt: `${date}T${time}:00.000Z`, status: 'published', trigger: 'schedule', items: 24, deadLinks: [], feeds: [{ source: 'x', ok: true }], ...o });
test('sổ theo dõi: đúng hạn, trễ, thiếu, bấm tay, bị từ chối', () => {
  const r = ledger([
    rep('2027-01-01', '12:20', { deadLinks: [{}, {}], items: 23, feeds: [{ source: 'nasa', ok: false }] }),
    rep('2027-01-02', '15:10'), rep('2027-01-04', '12:20', { trigger: 'workflow_dispatch' }),
    rep('2027-01-05', '12:20', { status: 'rejected' }), rep('2027-01-05', '13:50')
  ], '2027-01-01', 14, new Date('2027-01-05T16:00:00Z'));
  assert.deepEqual(r.rows.map((x) => x.onTime), [true, false, false, false, true]);
  assert.equal(r.days, 5); assert.equal(r.onTime, 2); assert.equal(r.deadRate, 2.7); assert.deepEqual(r.rows[0].blocked, ['nasa']);
});
