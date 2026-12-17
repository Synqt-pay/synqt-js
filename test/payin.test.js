// The payment sheet's model, its bank list, return and app link checks, and the loader's keyframes.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Money, Synqt} from '../src/index.js';
import {ease, isReturn, isUnsafeLink, orbitDot} from '../src/internal.js';
import {methodForms} from '../src/generated.js';

/** A fetch that records each request and answers with `reply(request)`: `[status, body]`. */
function fakeFetch(reply) {
  const sent = [];
  const fetch = async (url, init) => {
    const request = { url, ...init, json: init.body && JSON.parse(init.body) };
    sent.push(request);
    const [status, body] = reply(request);
    return new Response(body, { status });
  };
  return { fetch, sent };
}

const payin = (id = 'order-1', fetch = undefined) =>
  new Synqt('sandbox', fetch && { fetch }).payin({
    token: 'a.b+c', payinID: id, money: new Money('12.30', 'ZAR'), returnURL: 'https://x.io/return', callbackURL: 'https://x.io/cb',
  });

test('status gives the failure its wording for payers, and the merchant message stays separate', async () => {
  const { fetch } = fakeFetch(() => [200, '{"process":{"status":"FAILED","failureReasons":{"failureReasonCode":"ENTITY_EXPIRED","message":"Expired"}}}']);
  const status = await payin('order-1', fetch).status();
  assert.equal(status.failureReason.code, 'ENTITY_EXPIRED');
  assert.equal(status.failureReason.message, 'Expired');
  assert.equal(status.failureReason.payerMessage, 'The payment was not approved in time. Start a new payment to try again.');
});

test('payment options carry operators and payer-facing names', async () => {
  const { fetch } = fakeFetch(() => [200, JSON.stringify({ data: [
    { paymentMethodCode: 'FPX', paymentOperators: [{ code: 'MBB', name: 'Maybank' }] },
    { paymentMethodCode: 'BRAND_NEW', segmentCode: 'S1' },
  ] })]);
  const [fpx, other] = await payin('order-1', fetch).availablePaymentOptions();
  assert.equal(fpx.name, 'FPX online banking');
  assert.deepEqual(fpx.operators, [{ code: 'MBB', name: 'Maybank', externalProviders: [] }]);
  assert.equal(other.name, undefined); // the sheet cannot show it, so it has no payer-facing name
  assert.equal(other.segmentCode, 'S1');
});

test('orbit dots follow the Lottie keyframes', () => {
  const near = (actual, expected, tolerance = 0.001) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} vs ${expected}`);
  near(ease(0), 0);
  near(ease(0.5), 0.5);
  near(ease(1), 1);
  near(orbitDot(0)[1], 40);
  near(orbitDot(96.05)[0], 360, 0.01); // one full turn
  near(orbitDot(130)[1], 0); // resting in the hub
  near(orbitDot(-7.2)[1], 35.51, 0.05); // aqua runs 7.2 frames behind
});

test('return url matches its path only', () => {
  assert.ok(isReturn('https://x.io/return?idPayin=1', 'https://x.io/return'));
  assert.ok(!isReturn('https://x.io/returned', 'https://x.io/return'));
  assert.ok(!isReturn('https://evil.io/return', 'https://x.io/return'));
});

/** The sheet's bank list for Pay offline, with SYNQT answering each request with the next of `statuses` (the last repeats). */

async function sheetBanks(statuses, signal, onRequest = () => {}) {
  let requests = 0;
  const { fetch } = fakeFetch(() => {
    onRequest();
    const status = statuses[Math.min(requests++, statuses.length - 1)];
    return [status, status === 200 ? '{"data":[{"paymentMethodCode":"OFFLINE","paymentOperators":[{"code":"ABSA","name":"Absa"}]}]}' : '{"errors":[]}'];
  });
  const loaded = await payin('order-1', fetch)._sheetOperators(methodForms.find((form) => form.code === 'OFFLINE'), signal, 1);
  return { loaded, requests };
}

test('the bank list is tried twice more after a server error, then loads', async () => {
  const { loaded, requests } = await sheetBanks([503, 500, 200]);
  assert.deepEqual(loaded.map((operator) => operator.code), ['ABSA']);
  assert.equal(requests, 3);
});

test('three server errors mean the bank list could not be loaded', async () => {
  assert.deepEqual(await sheetBanks([503]), { loaded: undefined, requests: 3 });
});

test('a refusal of the bank list is not retried', async () => {
  assert.deepEqual(await sheetBanks([403]), { loaded: undefined, requests: 1 });
});

test('closing the sheet stops the bank list retries', async () => {
  const controller = new AbortController();
  assert.deepEqual(await sheetBanks([503], controller.signal, () => controller.abort()), { loaded: undefined, requests: 1 });
});

test('app links are judged on the scheme the browser parses, so control characters and tabs cannot hide javascript:', () => {
    for (const link of ['javascript:alert(1)', ' JavaScript:alert(1)', '\u0001javascript:alert(1)', '\u001fjavascript:alert(1)',
        'java\tscript:alert(1)', 'java\nscript:alert(1)', 'data:text/html,x', 'vbscript:x', 'file:///etc/hosts', 'not a url']) {
        assert.equal(isUnsafeLink(link), true, JSON.stringify(link));
    }
    for (const link of ['https://pay.example/x', 'zapper://pay?x=1', 'snapscan://x', 'upi://pay?pa=x@bank']) {
        assert.equal(isUnsafeLink(link), false, link);
    }
});
