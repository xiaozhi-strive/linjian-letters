# 小鸡来信 · 林间信笺版

2026-12-04 更新：品牌改为「小鸡来信」，作者改为「小鸡」，地点改为长沙；页头、邮票、作者头像和浏览器图标使用用户提供的图片。邮件由演示改为 QQ 订阅申请接口，配置及待办见 MAIL-SETUP.md 与 KNOWN-ISSUES.md。以下内容记录此前视觉改版。

在现有 HTML / CSS / JavaScript 个人主页上参考三种 VibeFather 设计。保留个人资料、全部文章、hash 路由、文章搜索、筛选、RSS 导出、订阅演示与主题切换。

## 参考筛选

| 参考 | 采用的部分 | 实际演示 |
| --- | --- | --- |
| Personal Blog Website | 文学杂志式首屏、较宽首页与较窄正文、期号和日期层级、文章列表与阅读进度 | https://demo.vibefather.ai/20aab8fd-b9ef-4201-af69-0f086f3dfe42/index.html |
| Newsletter Landing Page | 暖纸色、邮戳和邮票、可阅读的首封来信、克制的悬停动效 | https://demo.vibefather.ai/be54a155-c4e3-49ab-8a79-efd076ceaa8d/index.html |
| Copywriter Portfolio Website | 大字与小字的明确对比、局部划线、宽松的章节节奏 | https://demo.vibefather.ai/f033bd0d-3b58-4dc6-91cd-a64367cc0596/index.html |

配色适配站名与现有中文内容：暖纸白 `#F8F5ED`、深墨绿 `#29382D`、链接绿 `#3D614A`、邮戳红 `#A34C36`。中文标题使用本机宋体 / 思源宋体一类衬线字体，英文辅助文字搭配本机等宽字体。页面不依赖远程字体、图片或框架。

首屏使用原创 SVG 林间小路版画，最新文章可直接打开。原介绍全文保存在“关于写信的人”的展开区域。原有最近文章、精选文章、此刻、阅读与订阅入口均保留，并重新分配视觉权重。移动端改为单栏，首页边注并排；正文独立控制阅读宽度。浅色与深色模式共用语义色变量。

`editorial.css` 是独立的视觉改版层，加载在原 `styles.css` 之后；共享控件的基础样式仍由原样式表提供。恢复改版前的页面时，可使用工作区 `.checks/lin-letters-before-vibefather/` 中的原文件。

设计规范保存于工作区 `vibefather/personal-blog-website/DESIGN.md`、`vibefather/newsletter-landing-page/DESIGN.md`、`vibefather/copywriter-portfolio-website/DESIGN.md`。

参考设计署名：VibeFather，CC BY-NC 4.0。页面页脚和关于页面保留署名与链接。本次只修改本地项目，未发布到 Vercel。

## 验证

- 浏览器检查了桌面首页、文章列表、正文与 390px 手机首页、订阅页，未发现横向溢出或控制台错误。
- 关键词与分类组合搜索、文章跳转和返回后筛选恢复、空结果与清空筛选均正常。
- 完整介绍可以展开和收起；浅色 / 深色切换及刷新后的偏好保存正常。
- 订阅演示的空地址校验、合法示例地址反馈及输入清除正常，仍不发送邮件或创建真实订阅。
- 主要辅助文字、强调文字与按钮文字的静态色值对比度达到 4.5:1。
