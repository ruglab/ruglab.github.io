import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultCampaign, loadCampaign, settleDebt, debtStatus, DEBT } from '../src/campaign/Campaign.js';

const morningAfter = (state, day) => { state.day = day + 1; return state; };

test('nothing is due before the morning after the due day', () => {
  const s = defaultCampaign(false);
  s.day = DEBT.due[0];
  assert.equal(settleDebt(s, 99999), null);
  assert.equal(debtStatus(s).amount, DEBT.amounts[0]);
});

test('paying every installment ends the tape well', () => {
  const s = defaultCampaign(false);
  let cash = 10000;
  for (const [i, day] of DEBT.due.entries()) {
    const r = settleDebt(morningAfter(s, day), cash);
    assert.equal(r.paid, true); cash -= r.amount;
    assert.equal(r.ending, i === DEBT.due.length - 1 ? 'quitado' : null);
  }
  assert.equal(debtStatus(s), null);
});

test('a missed installment rolls into the next with interest; two misses end the tape', () => {
  const s = defaultCampaign(false);
  const first = settleDebt(morningAfter(s, DEBT.due[0]), 0);
  assert.equal(first.paid, false); assert.equal(first.ending, null);
  const carry = Math.round(DEBT.amounts[0] * (1 + DEBT.interest) / 10) * 10;
  assert.equal(debtStatus(s).amount, DEBT.amounts[1] + carry);
  const second = settleDebt(morningAfter(s, DEBT.due[1]), 0);
  assert.equal(second.ending, 'cobrado');
});

test('late but complete payment is its own ending, and the ledger survives a reload', () => {
  const s = defaultCampaign(false);
  settleDebt(morningAfter(s, DEBT.due[0]), 0);
  settleDebt(morningAfter(s, DEBT.due[1]), 1e6);
  const reloaded = loadCampaign(JSON.parse(JSON.stringify(s)), false);
  assert.deepEqual(reloaded.debt, s.debt);
  const last = settleDebt(morningAfter(reloaded, DEBT.due[2]), 1e6);
  assert.equal(last.ending, 'quitado_atraso');
});
