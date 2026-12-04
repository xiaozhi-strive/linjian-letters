'use strict';
(function (root) {
  function contactEmail(value) {
    const email = typeof value === 'string' ? value.trim() : '';
    return /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?)+$/i.test(email) &&
      email.length <= 254 && !/@(?:example\.(?:com|net|org)|localhost)$/i.test(email) ? email : '';
  }
  async function sendSubscription(endpoint, payload, fetcher, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, timeoutMs || 20000);
    try {
      const response = await (fetcher || root.fetch.bind(root))(endpoint, {
        method: 'POST', headers: { 'Content-Type':'application/json' },
        body: JSON.stringify(payload), signal: controller.signal
      });
      if (response.status === 404 || response.status === 405) return {ok:false,message:'邮件订阅暂未开放，请直接联系小鸡。'};
      let data;
      try { data = await response.json(); } catch (_) { return {ok:false,message:'暂时无法确认提交结果，请稍后再试。'}; }
      if (!data || typeof data !== 'object') return {ok:false,message:'暂时无法确认提交结果，请稍后再试。'};
      if (!response.ok || data.ok !== true) return {ok:false,message:typeof data.message === 'string' ? data.message : '订阅申请未发送成功，请稍后重试。'};
      return {ok:true,message:'订阅申请已发送给小鸡，请留意邮箱中的确认回复。'};
    } catch (error) {
      return {ok:false,message:error.name === 'AbortError' ? '请求超时，暂时无法确认是否送达。请稍后检查邮箱或联系小鸡。' : '网络连接失败，请检查网络后重试。'};
    } finally { clearTimeout(timer); }
  }
  const api = { contactEmail:contactEmail, sendSubscription:sendSubscription };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.XiaojiMail = api;
})(typeof window !== 'undefined' ? window : globalThis);
