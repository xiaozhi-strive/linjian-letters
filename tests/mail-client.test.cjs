'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { sendSubscription, contactEmail } = require('../mail-client.js');

test('contact uses a valid configured address and never the placeholder', () => {
  assert.equal(contactEmail(' 1813600380@qq.com '), '1813600380@qq.com');
  for (const email of ['', 'hello@example.com', 'a@b', 'hello@example.com\r\nBcc:x@y.com']) assert.equal(contactEmail(email), '');
});
test('only a successful API acknowledgement counts as a submitted application', async () => {
  let request;
  const result = await sendSubscription('api/subscribe', {email:'reader@example.net',consent:true}, async (url, options) => {
    request = {url,...options};
    return {ok:true,status:200,json:async () => ({ok:true,message:'申请已发送'})};
  });
  assert.equal(result.ok,true);
  assert.equal(request.url,'api/subscribe');
  assert.equal(request.method,'POST');
  assert.equal(JSON.parse(request.body).consent,true);
});
test('static hosting, missing configuration and provider errors cannot pretend success', async () => {
  for (const status of [404,405,429,502,503]) {
    const result = await sendSubscription('api/subscribe',{},async () => ({ok:false,status,json:async () => ({ok:false,message:'暂不可用'})}));
    assert.equal(result.ok,false);
    assert.ok(result.message);
  }
  const html = await sendSubscription('api/subscribe',{},async () => ({ok:true,status:200,json:async () => {throw new Error('HTML page');}}));
  assert.equal(html.ok,false);
  const wrong = await sendSubscription('api/subscribe',{},async () => ({ok:true,status:200,json:async () => ({})}));
  assert.equal(wrong.ok,false);
  const empty = await sendSubscription('api/subscribe',{},async () => ({ok:true,status:200,json:async () => null}));
  assert.equal(empty.ok,false);
  assert.match(empty.message,/确认/);
});
test('offline and timeout failures provide retry guidance', async () => {
  const offline = await sendSubscription('api/subscribe',{},async () => {throw new TypeError('Failed to fetch');});
  assert.equal(offline.ok,false);
  assert.match(offline.message,/网络/);
  const timeout = await sendSubscription('api/subscribe',{},async (_,options) => new Promise((_,reject) => options.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')))),5);
  assert.equal(timeout.ok,false);
  assert.match(timeout.message,/超时/);
});
