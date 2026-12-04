'use strict';

const { createHash } = require('node:crypto');

function validEmail(value) {
  return typeof value === 'string' && value.length <= 254 &&
    /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?)+$/i.test(value) &&
    value.split('@')[0].length <= 64;
}

function createSubscriptionHandler({ env = process.env, createTransport, now = Date.now } = {}) {
  const recent = new Map();
  let transport;
  function reply(res, status, message) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ ok: status === 200, message }));
  }
  return async function subscribe(req, res) {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return reply(res, 405, '请通过订阅表单提交。');
    }
    const origin = req.headers.origin;
    if (origin) {
      let allowed = false;
      try {
        const parsed = new URL(origin);
        allowed = /^https?:$/.test(parsed.protocol) && (env.SITE_URL ? parsed.origin === new URL(env.SITE_URL).origin : parsed.host === req.headers.host);
      } catch (_) {}
      if (!allowed) return reply(res, 403, '请从本站订阅页面提交。');
    }
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return reply(res, 415, '提交格式不正确，请刷新后重试。');
    const body = req.body;
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    if (!validEmail(email) || body.consent !== true || body.website) return reply(res, 400, '请填写有效邮箱，并同意接收来信。');
    const owner = (env.SMTP_USER || '').trim();
    const recipient = (env.SUBSCRIPTION_TO || owner).trim();
    if (!validEmail(owner) || !validEmail(recipient) || !env.SMTP_PASS) return reply(res, 503, '邮件订阅暂未开放，请直接联系作者或稍后再试。');

    // Per-instance throttling limits accidental duplicates. See KNOWN-ISSUES.md for distributed limits.
    const time = now();
    for (const [key, expires] of recent) if (expires <= time) recent.delete(key);
    const ip = env.VERCEL ? req.headers['x-vercel-forwarded-for'] : req.socket?.remoteAddress;
    const keys = ['email:' + email.toLowerCase(), 'ip:' + (ip || 'unknown')].map(value => createHash('sha256').update(value).digest('hex'));
    if (keys.some(key => recent.has(key)) || recent.size >= 10000) {
      res.setHeader('Retry-After', '60');
      return reply(res, 429, '提交较频繁，请一分钟后再试。');
    }
    keys.forEach(key => recent.set(key, time + 60000));
    try {
      if (!transport) transport = createTransport({
        host: 'smtp.qq.com', port: 465, secure: true,
        auth: { user: owner, pass: env.SMTP_PASS },
        connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
        disableFileAccess: true, disableUrlAccess: true
      });
      const result = await transport.sendMail({
        from: { name: '小鸡来信', address: owner }, to: recipient, replyTo: email,
        subject: '【小鸡来信】新的订阅申请',
        text: '有读者申请订阅「小鸡来信」。\n\n读者邮箱：' + email + '\n提交时间：' + new Date(time).toISOString() +
          '\n\n读者已勾选同意接收来信。请回复确认订阅；收到确认后再加入通讯名单。读者可回复邮件申请退订。\n此邮件为网站订阅申请通知。'
      });
      if (!Array.isArray(result.accepted) || !result.accepted.some(address => String(address).toLowerCase() === recipient.toLowerCase())) throw new Error('Recipient rejected');
      return reply(res, 200, '订阅申请已发送给小鸡，请留意邮箱中的确认回复。');
    } catch (_) {
      // Provider errors may contain addresses or credentials. Do not return them to visitors.
      return reply(res, 502, '暂时无法发送订阅申请，请稍后重试，或直接给小鸡写信。');
    }
  };
}

module.exports = { createSubscriptionHandler, validEmail };
