'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSubscriptionHandler } = require('../lib/subscription.cjs');

const config = { SMTP_USER: 'owner@qq.com', SMTP_PASS: 'test-only-password', SITE_URL: 'https://letters.example' };

function setup(overrides = {}, sendMail = async () => ({ accepted: ['owner@qq.com'], rejected: [] })) {
  const messages = [];
  const transports = [];
  const handler = createSubscriptionHandler({
    env: { ...config, ...overrides },
    createTransport(options) {
      transports.push(options);
      return { sendMail: async message => { messages.push(message); return sendMail(message); } };
    }
  });
  async function request(body = { email: 'reader@example.net', consent: true }, changes = {}) {
    const req = { method: 'POST', body, headers: { origin: 'https://letters.example', host: 'letters.example', 'content-type': 'application/json' }, socket: { remoteAddress: '127.0.0.1' }, ...changes };
    const res = { headers: {}, setHeader(key, value) { this.headers[key] = value; }, end(value) { this.body = value ? JSON.parse(value) : null; } };
    await handler(req, res);
    return { status: res.statusCode, headers: res.headers, body: res.body };
  }
  return { request, messages, transports };
}

test('valid request sends to the fixed owner, with reader as reply-to, over QQ TLS', async () => {
  const s = setup();
  const result = await s.request({ email: ' reader+tag@example.net ', consent: true });
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
  assert.match(result.body.message, /申请/);
  assert.equal(s.messages[0].to, 'owner@qq.com');
  assert.equal(s.messages[0].from.address, 'owner@qq.com');
  assert.equal(s.messages[0].replyTo, 'reader+tag@example.net');
  assert.match(s.messages[0].text, /reader\+tag@example.net/);
  assert.equal(s.transports[0].host, 'smtp.qq.com');
  assert.equal(s.transports[0].port, 465);
  assert.equal(s.transports[0].secure, true);
  assert.equal(s.messages.length, 1);
});

test('invalid addresses, header injection, oversized and missing consent never send mail', async () => {
  for (const body of [null, {}, {email: 'a@b'}, {email: 'a@example.net\r\nBcc: another@example.net', consent: true}, {email: 'x'.repeat(255)+'@example.net', consent: true}, {email: 'reader@example.net', consent: false}, {email: 'reader@example.net', consent: true, website: 'spam'}]) {
    const s = setup();
    assert.equal((await s.request(body)).status, 400);
    assert.equal(s.messages.length, 0);
  }
});

test('SMTP configuration is required and does not report success without delivery', async () => {
  const s = setup({SMTP_PASS: ''});
  const result = await s.request();
  assert.equal(result.status, 503);
  assert.equal(result.body.ok, false);
  assert.equal(s.messages.length, 0);
});

test('provider errors and rejected recipients return failure without exposing secrets', async () => {
  for (const send of [async () => { throw new Error('test-only-password private provider failure'); }, async () => ({ accepted: [], rejected: ['owner@qq.com'] })]) {
    const s = setup({}, send);
    const result = await s.request();
    assert.equal(result.status, 502);
    assert.equal(result.body.ok, false);
    assert.doesNotMatch(JSON.stringify(result), /test-only-password|private provider/);
  }
});

test('blocks wrong methods, cross-origin form posts and unsupported body formats', async () => {
  const s = setup();
  assert.equal((await s.request(undefined, {method:'GET'})).status, 405);
  assert.equal((await s.request(undefined, {headers:{origin:'https://other.example',host:'letters.example','content-type':'application/json'}})).status, 403);
  assert.equal((await s.request(undefined, {headers:{host:'letters.example','content-type':'text/plain'}})).status, 415);
  assert.equal(s.messages.length, 0);
});

test('recipient cannot be overridden and repeated requests are limited', async () => {
  const s = setup();
  assert.equal((await s.request({email:'reader@example.net',consent:true,to:'victim@example.net'})).status,200);
  assert.equal(s.messages[0].to, 'owner@qq.com');
  const limited = await s.request();
  assert.equal(limited.status,429);
  assert.equal(limited.body.ok,false);
  assert.ok(limited.headers['Retry-After']);
  assert.equal(s.messages.length,1);
});
