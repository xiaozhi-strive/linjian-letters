# 小鸡来信 · 个人主页

参考 https://anpingwhale.com/ 的文字优先与日期归档结构，制作的中文个人主页。当前视觉采用“林间信笺”方向：以 VibeFather 的 Personal Blog Website 为主要参考，吸收 Newsletter Landing Page 的信笺细节，以及 Copywriter Portfolio Website 的标题层级与留白。示例文章、植物线稿与林间版画为本项目原创。详细参考、演示链接及设计取舍见 DESIGN-NOTES.md。

## 打开

直接打开本文件夹的 index.html 可以阅读文章。邮件订阅需要服务端，请使用下面的本地服务或部署到 Vercel。

本地运行（Node.js 22+）：

```powershell
npm install
npm start
```

访问 http://127.0.0.1:5190 。任意静态服务器也可用于阅读预览，但不能执行邮件接口。

## 功能

- 首页：大字自我介绍、带原创 SVG 版画的最新来信、可展开的完整介绍、最近文章、精选信笺、当前生活与阅读边注。
- 文章：按年份归档、全文关键词搜索、主题组合筛选、空结果提示、随机阅读。搜索与分类写入链接，支持刷新、分享与返回列表后恢复。
- 阅读页：全文、阅读进度、下一篇、复制链接、回到顶部，浏览器前进/后退与直接链接可用。
- 此刻：当前工作、生活目标、在读书目与最近更新日期。
- 订阅：申请通过 QQ SMTP 发到作者邮箱；校验地址和订阅同意、提交状态、失败保留输入、超时与重复提交限制。作者回复确认后人工维护订阅。另含全部文章全文的 RSS XML 快照下载。
- 联系：1813600380@qq.com，可复制邮箱或打开邮件应用；是否开放联系独立于示例文章开关。
- 标识：使用用户提供的小鸡图片，适配页头、邮票、作者头像、浏览器图标和手机书签。
- 顶部圆形太阳／月亮图标一键切换浅色与深色，首次跟随系统；手动选择后记住偏好，刷新不闪白，同浏览器多标签同步。主题初始化由样式表之前的 theme.js 完成。
- 手机端正文、辅助文字与点击区域经过调整；支持键盘操作、减少动画偏好，以及深色模式下的白底打印。

## 修改内容

所有个人资料及文章在 **site-data.js** 中。修改 name、subtitle、author、logo、email、location、intro、now、posts 等字段即可。`subscriptionEndpoint` 默认为同站点 `api/subscribe`；SMTP 密钥不得写入此文件。

文本字段写普通文本，不写 HTML。程序会对内容进行转义。

文章使用唯一的英文 slug、ISO 日期 YYYY-MM-DD、中文分类、摘要、阅读分钟数和正文段落；设置 featured: true 后会出现在精选列表。sections 可包含 heading、paragraphs 和 quote。

首屏、页脚与“关于”页面的少量文案在 **index.html / app.js** 中；当前配色、字体、留白在 **editorial.css** 中配置，**styles.css** 保留共享控件的基础样式。新增改版层同时覆盖浅色、深色、手机布局、减少动画偏好与打印样式。

## 发布说明

将本文件夹作为独立项目导入 Vercel，Framework Preset 选择 Other，不需要构建命令。如果从包含多个项目的工作区部署，将 Root Directory 设为 `personal`。仓库已包含 vercel.json 配置和 `api/subscribe.js` 函数。页面使用 hash 路由。

- 将 site-data.js 的 siteUrl 设置为部署后的完整首页地址，可让导出的 RSS 含公开文章链接。
- RSS 是按当前文章数据生成的静态快照。若需要可持续订阅的 feed，需要发布并更新独立的 feed 文件或接入服务。
- QQ 邮件配置见 [MAIL-SETUP.md](MAIL-SETUP.md)。未设置授权码时返回明确的未开放提示，不显示成功。
- `exampleContent` 仅控制示例经历/文章说明，不控制联系邮箱或订阅功能。
- 不包含统计跟踪，不访问外部字体或图片；浏览器仅存储主题选择。读者主动提交订阅时，邮箱通过服务端发送到作者的 QQ 邮箱。

## 验证与待办

`npm test` 运行邮件服务和前端请求逻辑测试。真实 QQ 投递需配置授权码后验证；测试使用模拟发信，不会发送实际邮件。

其他问题和本次验证边界见 [KNOWN-ISSUES.md](KNOWN-ISSUES.md)。GitHub 的 main 分支关联现有 Vercel 项目，推送后需确认生产部署状态；邮件环境变量在 Vercel 中单独配置。

