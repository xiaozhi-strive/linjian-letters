'use strict';
const nodemailer = require('nodemailer');
if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
  console.error('未配置 QQ 邮箱或 SMTP 授权码，请先运行 scripts/setup-mail.ps1。');
  process.exitCode = 1;
} else {
  const transport = nodemailer.createTransport({ host:'smtp.qq.com',port:465,secure:true,auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS},connectionTimeout:8000,greetingTimeout:8000,socketTimeout:12000 });
  transport.verify().then(() => console.log('QQ SMTP 连接与登录验证成功；未发送邮件。')).catch(error => {
    console.error(error.code === 'EAUTH' ? 'QQ SMTP 登录失败，请检查授权码与邮箱地址。' : 'QQ SMTP 连接失败，请检查网络及邮箱 SMTP 设置。');
    process.exitCode = 1;
  }).finally(() => transport.close());
}
