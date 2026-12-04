'use strict';

(function () {
  const site = window.PERSONAL_SITE;
  if (!site) return;
  const mail = window.XiaojiMail;
  const emailAddress = mail.contactEmail(site.email);
  const posts = site.posts.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
  const postMap = new Map(posts.map(function (post) { return [post.slug, post]; }));
  const main = document.getElementById('main');
  const toast = document.getElementById('toast');
  const progress = document.querySelector('#reading-progress span');
  const backTop = document.getElementById('back-top');
  const filters = { query: '', category: '全部' };
  let currentRoute = '';
  let archiveReturnHref = '#/writing';
  let isArticle = false;
  let toastTimer;
  let scrollQueued = false;

  function esc(value) {
    const replacements = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (letter) { return replacements[letter]; });
  }
  function icon(name, className) {
    return '<svg class="icon' + (className ? ' ' + className : '') + '" aria-hidden="true"><use href="#icon-' + name + '"/></svg>';
  }
  function postHref(post) { return '#/post/' + encodeURIComponent(post.slug); }
  function logoImage() { return '<img src="' + esc(site.logo) + '" alt="" width="48" height="48">'; }
  function readDate(date) { return date.replace(/-/g, '.'); }
  function sectionTitle(number, title, link, label) {
    return '<div class="section-title"><h2><span class="section-index">' + number + '</span>' + title + '</h2>' +
      (link ? '<a class="more-link" href="' + link + '">' + label + icon('arrow') + '</a>' : '') + '</div>';
  }
  function titleMarkup(kicker, title, description) {
    return '<header class="page-heading"><span class="eyebrow">' + kicker + '</span><h1 tabindex="-1">' + title +
      '</h1>' + (description ? '<p class="lead">' + description + '</p>' : '') + '</header>';
  }
  function postRow(post, options) {
    options = options || {};
    return '<li class="post-row' + (options.newest ? ' newest' : '') + '"><time class="post-date" datetime="' + esc(post.date) + '">' +
      (options.shortDate ? post.date.slice(5).replace('-', '/') : readDate(post.date)) + '</time><div><a class="post-title" href="' + postHref(post) + '">' + esc(post.title) +
      '</a>' + (options.excerpt ? '<p class="post-excerpt">' + esc(post.excerpt) + '</p>' : '') + '</div><span class="row-end">' +
      (options.excerpt ? '<span class="favorite-mark" aria-hidden="true">✧</span>' : '<span class="post-category">' + esc(post.category) + '</span>' + icon('arrow', 'row-arrow')) + '</span></li>';
  }
  function illustration() {
    return '<svg class="forest-print" viewBox="0 0 420 210" fill="none" aria-hidden="true">' +
      '<path class="print-ground" d="M0 0h420v210H0z"/><circle class="print-sun" cx="292" cy="65" r="27"/>' +
      '<g stroke="currentColor" stroke-width="1" opacity=".24"><path d="M16 116Q87 41 163 99T302 100T407 101M16 125Q88 53 163 108T302 109T407 110M16 134Q88 65 163 117T302 118T407 119"/><path d="M19 180H401M19 186H401M19 192H401"/></g>' +
      '<path d="M0 153Q68 119 129 145T247 151T420 144V210H0Z" fill="currentColor" opacity=".08"/>' +
      '<g fill="currentColor"><path d="M73 35 55 73h11L43 113h17l-27 43h80l-26-43h16L81 73h10Z"/><path d="M134 69 120 98h8l-19 34h12l-19 31h64l-20-31h13l-18-34h8Z"/><path d="M348 54 331 88h11l-23 36h16l-23 39h73l-24-39h15l-22-36h10Z"/></g>' +
      '<g class="print-cuts" stroke-width="1.4"><path d="M73 55v119m0-89L61 76m12 35-20-17m20 47-25-20m25-27 10-10m-10 39 18-16m43-24v91m0-63-10-9m10 33-15-14m15 29 18-16m196-64v106m0-72-12-11m12 36-21-17m21 44-25-18m25-47 9-8m-9 39 15-13"/></g>' +
      '<path d="M68 157v23m10-23v23m53-18v16m7-16v16m207-15v18m6-18v18" stroke="currentColor" stroke-width="3"/>' +
      '<path d="M160 210c86-26 105-38 72-49-24-8-12-17 21-27" class="print-path" stroke-width="17"/>' +
      '<path d="M156 210c86-26 105-38 72-49-24-8-12-17 21-27" stroke="currentColor" stroke-width="1" stroke-dasharray="3 4" opacity=".5"/>' +
      '<path d="M194 56q6-5 12 0 6-5 12 0m-38 15q4-4 9 0 4-4 9 0" stroke="currentColor" stroke-width="1.4"/>' +
      '<g stroke="currentColor" opacity=".4"><path d="M9 17h12M15 11v12m384-6h12m-6-6v12M9 195h12m-6-6v12m384-6h12m-6-6v12"/></g></svg>';
  }

  function journalRow(post, index) {
    return '<li class="journal-row"><span class="journal-number" aria-hidden="true">' + String(index + 1).padStart(2, '0') + '</span><div class="journal-entry">' +
      '<div class="journal-entry-meta"><time datetime="' + esc(post.date) + '">' + readDate(post.date) + '</time><span>' + esc(post.category) + '</span>' +
      (index === 0 ? '<span class="new-label">新写的</span>' : '') + '</div><h3><a href="' + postHref(post) + '">' + esc(post.title) +
      '</a></h3><p>' + esc(post.excerpt) + '</p></div><span class="journal-readtime">' + post.minutes + ' MIN' + icon('up-right') + '</span></li>';
  }

  function homePage() {
    const featured = posts.filter(function (post) { return post.featured; }).slice(0, 3);
    const latest = posts[0];
    const letter = latest ? '<a class="lead-letter" href="' + postHref(latest) + '" aria-label="阅读最新来信：' + esc(latest.title) + '">' +
      '<div class="letter-postage"><span class="letter-issue">LETTER No. ' + String(posts.length).padStart(2, '0') + '<small>寄给偶尔路过的你</small></span>' +
      '<span class="postmark" aria-hidden="true">' + esc(site.subtitle) + '<br><b>' + latest.date.slice(0, 7).replace('-', ' · ') + '</b></span><span class="letter-stamp" aria-hidden="true">' + logoImage() + '<small>小鸡邮局</small></span></div>' +
      '<figure class="letter-art">' + illustration() + '<figcaption>A LITTLE ROOM TO WANDER.</figcaption></figure>' +
      '<div class="letter-copy"><span class="eyebrow">最新来信 / ' + esc(latest.category) + '</span><h2>' + esc(latest.title) + '</h2><p>' + esc(latest.excerpt) + '</p>' +
      '<div class="letter-bottom"><span>' + readDate(latest.date) + ' · ' + latest.minutes + ' 分钟阅读</span><span class="letter-open">拆开这封信' + icon('up-right') + '</span></div></div></a>' : '';
    return '<div class="page home-page"><div class="journal-meta"><span>一个认真生活的人的小站</span><span><i class="now-dot" aria-hidden="true"></i>' + esc(site.location) + ' · EST. 2026</span></div>' +
      '<section class="introduction" aria-labelledby="home-heading"><div class="intro-main"><span class="eyebrow"><span class="eyebrow-rule" aria-hidden="true"></span>A SMALL CORNER OF THE INTERNET</span>' +
      '<h1 id="home-heading" tabindex="-1">保持好奇，<br><em>慢慢生活。</em></h1><p class="intro-lead">' + esc(site.intro[0] || site.description) + '</p>' +
      '<div class="intro-actions"><a class="primary-button" href="' + (latest ? postHref(latest) : '#/writing') + '">读一封来信' + icon('arrow') + '</a><a class="more-link" href="#/now">我此刻在做什么' + icon('up-right') + '</a></div>' +
      '<div class="intro-signoff"><span class="signature">' + esc(site.author) + '</span><span>写于 ' + esc(site.location) + '，一个寻常的日子</span></div></div>' + letter + '</section>' +
      '<details class="author-note"><summary><span><span class="micro-label">BEHIND THE LETTERS</span>关于写信的人</span><span class="details-plus" aria-hidden="true">+</span></summary><div class="intro-copy">' +
      site.intro.slice(1).map(function (paragraph) { return '<p>' + esc(paragraph) + '</p>'; }).join('') +
      '<p>初次见面，不妨从<a class="inline-link" href="#/writing?category=精选">几篇喜欢的文章</a>开始。也可以看看，<a class="inline-link" href="#/now">我此刻在做什么</a>。</p></div></details>' +
      '<div class="journal-layout"><section class="home-section latest-section">' + sectionTitle('01', '最近写的', '#/writing', '全部文章') +
      '<ul class="journal-list">' + posts.slice(0, 5).map(journalRow).join('') + '</ul></section>' +
      '<aside class="journal-sidebar" aria-label="此刻的生活片段"><section class="sidebar-note"><span class="micro-label"><span class="now-dot" aria-hidden="true"></span>此刻 / NOW</span><h3>做一些小东西，<br>过一些慢日子。</h3>' +
      '<p>散步、阅读，给生活留一点空白。</p><a class="more-link" href="#/now">看看最近的我' + icon('up-right') + '</a><span class="sidebar-date">更新于 ' + readDate(site.updated) + '</span></section>' +
      '<section class="sidebar-reading"><span class="micro-label">正在读 / ON MY DESK</span><div class="reading-book" aria-hidden="true"><span>READING NOTES</span><b>' + esc(site.now.book.replace(/[《》]/g, '')) + '</b>' + icon('leaf') + '<small>THE ART OF LIVING SLOWLY</small></div>' +
      '<h3>' + esc(site.now.book) + '</h3><p>读得很慢，偶尔停下来想一会儿。</p><a class="more-link" href="#/writing?category=阅读">一些阅读笔记' + icon('up-right') + '</a></section></aside></div>' +
      '<section class="home-section featured-section">' + sectionTitle('02', '想与你分享', '#/writing?category=精选', '更多精选') +
      '<p class="section-description">如果你不知道从哪里读起，就从这里开始吧。</p><ul class="selected-letters">' + featured.map(function (post, index) {
        return '<li><a class="selected-letter" href="' + postHref(post) + '"><span class="selected-meta"><span>' + esc(post.category) + '</span><span>0' + (index + 1) + '</span></span><h3>' + esc(post.title) + '</h3><p>' + esc(post.excerpt) + '</p><span class="selected-footer">' + post.minutes + ' 分钟，慢慢读' + icon('arrow') + '</span></a></li>';
      }).join('') + '</ul></section>' +
      '<section class="closing-note" aria-label="下一封来信"><span class="closing-mark" aria-hidden="true">' + icon('mail') + '</span><div><span class="eyebrow">WORDS FIND THEIR WAY. SO DO WE.</span><h2>下一封来信，见。</h2><p>不必时常刷新，让文字在合适的时候与你相遇。</p></div><a class="primary-button" href="#/subscribe">订阅来信' + icon('arrow') + '</a></section></div>';
  }
  function writingPage(routeQuery) {
    const params = new URLSearchParams(routeQuery);
    const categories = ['全部', '精选'].concat(Array.from(new Set(posts.map(function (post) { return post.category; }))));
    const category = params.get('category');
    filters.category = category && categories.includes(category) ? category : '全部';
    filters.query = (params.get('q') || '').slice(0, 80);
    return '<div class="page writing-page">' + titleMarkup('NOTES ALONG THE WAY', '文章', '一些关于日常、阅读、行走和小小折腾的记录。<br>不着急，随便翻翻。') +
      '<section class="archive-tools" aria-label="文章搜索与筛选"><label class="search-box">' + icon('search') +
      '<span class="sr-only">搜索文章</span><input id="article-search" type="search" placeholder="找一篇文章，或一个关键词…" autocomplete="off" maxlength="80" value="' + esc(filters.query) + '"><span class="search-key" aria-hidden="true">/</span></label>' +
      '<div class="archive-filter-line"><div class="tag-list" role="group" aria-label="文章主题">' + categories.map(function (item) { return '<button class="tag-button" type="button" data-category="' + esc(item) + '" aria-pressed="' + (filters.category === item) + '">' + esc(item) + '</button>'; }).join('') +
      '</div><button class="random-button" type="button" data-random>' + icon('shuffle') + '随便读一篇</button></div><div class="archive-meta"><span id="archive-count" role="status" aria-live="polite" aria-atomic="true"></span><button class="clear-search" type="button" data-clear-search hidden>清空筛选</button></div></section>' +
      '<div id="archive-results"></div></div>';
  }
  function filteredPosts() {
    const query = filters.query.trim().toLocaleLowerCase();
    return posts.filter(function (post) {
      const text = [post.title, post.excerpt, post.category].concat(post.sections.flatMap(function (section) { return [section.heading || '', section.quote || ''].concat(section.paragraphs || []); })).join(' ').toLocaleLowerCase();
      return (filters.category === '全部' || (filters.category === '精选' ? post.featured : post.category === filters.category)) && (!query || text.includes(query));
    });
  }
  function archiveHref() {
    const params = new URLSearchParams();
    if (filters.category !== '全部') params.set('category', filters.category);
    if (filters.query) params.set('q', filters.query);
    return '#/writing' + (params.size ? '?' + params.toString() : '');
  }
  function renderArchive(syncUrl) {
    const target = document.getElementById('archive-results');
    if (!target) return;
    archiveReturnHref = archiveHref();
    if (syncUrl !== false && location.hash !== archiveReturnHref) {
      history.replaceState(history.state, '', archiveReturnHref);
    }
    const filtered = filteredPosts();
    document.getElementById('archive-count').textContent = '共 ' + filtered.length + ' 篇文章' + (filters.category !== '全部' ? ' · ' + filters.category : '');
    document.querySelectorAll('[data-category]').forEach(function (button) { button.setAttribute('aria-pressed', String(button.dataset.category === filters.category)); });
    document.querySelector('[data-clear-search]').hidden = !filters.query && filters.category === '全部';
    if (!filtered.length) {
      target.innerHTML = '<div class="empty-state">' + icon('search') + '<h2>这一次，还没有找到。</h2><p>换一个关键词，或者让所有文章重新出现。</p><button class="text-button" type="button" data-clear-search>看看全部文章</button></div>';
      return;
    }
    const groups = new Map();
    filtered.forEach(function (post) {
      const year = post.date.slice(0, 4);
      if (!groups.has(year)) groups.set(year, []);
      groups.get(year).push(post);
    });
    target.innerHTML = Array.from(groups).map(function (entry) {
      return '<section aria-labelledby="year-' + entry[0] + '"><h2 class="archive-year" id="year-' + entry[0] + '">' + entry[0] + '<small>' + entry[1].length + ' POSTS</small></h2><ul class="post-list archive-list">' +
        entry[1].map(function (post) { return postRow(post, { shortDate: true }); }).join('') + '</ul></section>';
    }).join('');
  }
  function nowPage() {
    return '<div class="page now-page">' + titleMarkup('A LITTLE UPDATE FROM MY LIFE', '此刻', '这是一个会慢慢变化的页面。<br>记录我最近在做什么，也记录一些还在路上的愿望。') +
      '<div class="now-location"><span class="now-dot"></span><span>此刻在 ' + esc(site.location) + ' · ' + readDate(site.updated) + ' 更新</span></div>' +
      '<section class="now-section"><h2>正在做的事</h2><p>' + esc(site.now.work) + '</p></section>' +
      '<section class="now-section"><h2>最近的生活</h2><p>' + esc(site.now.life) + '</p></section>' +
      '<section class="now-section"><h2>一些小小的愿望</h2><ul class="now-goals">' + site.now.goals.map(function (goal) { return '<li><span class="goal-square' + (goal.done ? ' done' : '') + '" aria-label="' + (goal.done ? '已完成' : '进行中') + '"></span><span>' + esc(goal.text) + '</span></li>'; }).join('') + '</ul></section>' +
      '<section class="now-section"><h2>放在手边的书</h2><div class="book-note"><div class="book-spine" aria-hidden="true">' + esc(site.now.book.replace(/[《》]/g, '')) + '</div><p><strong>' + esc(site.now.book) + '</strong>' + esc(site.now.bookNote) + '</p></div></section>' +
      '<div class="now-snapshot"><span>A SMALL MOMENT, LATELY.</span><p>' + esc(site.now.snapshot) + '</p></div><p class="updated-note">LAST UPDATED · ' + readDate(site.updated) + ' / 每隔一段时间，回来看看。</p></div>';
  }
  function postPage(post) {
    const next = posts[(posts.indexOf(post) + 1) % posts.length];
    return '<article class="page article-page"><header class="post-header"><a class="back-link" href="' + esc(archiveReturnHref) + '">' + icon('arrow') + '返回文章列表</a><span class="eyebrow">' + esc(post.category) + ' / FIELD NOTES</span>' +
      '<h1 tabindex="-1">' + esc(post.title) + '</h1><div class="article-meta"><time datetime="' + post.date + '">' + readDate(post.date) + '</time><span class="meta-dot">·</span><span>' + esc(site.author) +
      '</span><span class="meta-dot">·</span><span>约 ' + post.minutes + ' 分钟阅读</span></div></header><p class="article-intro">' + esc(post.excerpt) + '</p><div class="prose article-body">' +
      post.sections.map(function (section) {
        return '<section>' + (section.heading ? '<h2>' + esc(section.heading) + '</h2>' : '') +
          (section.paragraphs || []).map(function (paragraph) { return '<p>' + esc(paragraph) + '</p>'; }).join('') +
          (section.quote ? '<blockquote>' + esc(section.quote) + '</blockquote>' : '') + '</section>';
      }).join('') + '</div><div class="article-end" aria-hidden="true">· · ·</div>' +
      '<aside class="article-author"><span class="author-avatar" aria-hidden="true">' + logoImage() + '</span><div><strong>写字的人，' + esc(site.author) + '</strong><p>' + esc(site.description) + '</p></div></aside>' +
      '<div class="article-utilities"><button class="utility-button" type="button" data-copy-article>' + icon('copy') + '复制文章链接</button><a class="more-link" href="#/subscribe">喜欢这些文字？订阅来信' + icon('arrow') + '</a></div>' +
      '<div class="reading-next"><span class="eyebrow">READ A LITTLE MORE</span><a href="' + postHref(next) + '">' + esc(next.title) + icon('arrow') + '</a></div></article>';
  }
  function subscribePage() {
    return '<div class="page subscribe-page">' + titleMarkup('LET THE WORDS COME TO YOU', '订阅来信', '不必时常刷新，也不必担心错过。<br>让新写下的文字，在合适的时候与你相遇。') +
      '<section class="subscribe-panel"><span class="letter-symbol" aria-hidden="true">' + icon('mail') + '</span><h2>一封不定期的信</h2><p>关于日常的观察、读过的书和走过的路。<br>更新不多，每一封都慢慢写。</p>' +
      '<form class="subscribe-form" id="subscribe-form" novalidate><label for="subscriber-email">你的邮箱</label><div class="subscribe-input-row"><input id="subscriber-email" name="email" type="email" placeholder="you@example.com" maxlength="254" required autocomplete="email" aria-describedby="subscribe-hint email-error">' +
      '<button class="primary-button" type="submit">申请订阅' + icon('arrow') + '</button></div><input type="text" name="website" class="subscription-trap" tabindex="-1" autocomplete="off" aria-hidden="true"><label class="subscription-consent"><input type="checkbox" name="consent" required>我愿意接收小鸡来信，知道可以回复邮件退订。</label><p id="email-error" class="field-error" role="alert" hidden></p><p class="demo-hint" id="subscribe-hint">申请会发送给小鸡，由小鸡回复确认。邮箱仅用于订阅沟通；收到确认回复后开始接收来信。</p><div class="form-feedback" id="subscribe-feedback" role="status" aria-live="polite" hidden></div></form></section>' +
      '<section class="rss-section"><h2>' + icon('rss') + '用 RSS，按自己的节奏阅读</h2><p>喜欢用阅读器的你，也可以将这些文章带走。下面的文件包含本站全部 ' + posts.length + ' 篇文章的全文与原文链接。</p>' +
      '<div class="rss-actions"><button class="utility-button" type="button" data-download-rss>' + icon('rss') + '下载 RSS 文件</button><a class="more-link" href="#/writing">先看看全部文章' + icon('arrow') + '</a></div>' +
      '<p class="rss-file-note">当前导出的是静态 RSS 快照。要持续接收更新，需要发布网站并配置公开的订阅地址。</p>' +
      '<details class="rss-preview"><summary>查看本次收录的文章</summary><ul>' + posts.map(function (post) { return '<li><a href="' + postHref(post) + '">' + esc(post.title) + '</a></li>'; }).join('') + '</ul></details></section>' +
      '<section class="prose"><h2>阅读本身，就是一种支持</h2><p>如果某篇文章让你想起了一个人，或者某段经历，欢迎分享给朋友，也欢迎<a href="#/contact">写信告诉我</a>。有人愿意停下来读完，已经是很珍贵的事。</p></section></div>';
  }
  function contactPage() {
    return '<div class="page contact-page">' + titleMarkup('SAY HELLO, STAY A WHILE', '联系', '互联网上有很多擦肩而过。<br>如果愿意，我们可以从一句「你好」开始。') +
      '<p class="contact-quote">来聊聊吧，<br>不一定要有一个很重要的理由。</p><div class="prose"><p>可以是你最近读到的一本好书，一条值得散步的小路，或者读完某篇文章后想说的话。我也乐意聊设计、创作，以及那些还没有标准答案的问题。</p></div>' +
      '<div class="contact-actions"><p class="contact-label">DROP ME A LINE</p>' + (emailAddress ? '<div class="email-row"><a class="email-address" id="contact-email" href="mailto:' + esc(emailAddress) + '">' + esc(emailAddress) + '</a><button class="utility-button" type="button" data-copy-email>' + icon('copy') + '复制邮箱</button></div>' +
      '<p class="contact-example">通常会在空闲时认真回复。长信也欢迎，慢一点也没关系。</p><a class="mail-link" href="mailto:' + esc(emailAddress) + '?subject=' + encodeURIComponent('写给小鸡的一封信') + '">打开邮件应用' + icon('up-right') + '</a><p class="demo-hint">没有设置邮件应用？复制邮箱地址，到 QQ 邮箱网页版或你常用的邮箱写信即可。</p>' : '<p class="contact-example">联系邮箱暂未开放，请稍后再来看看。</p>') + '</div>' +
      '<div class="contact-topics"><section><h2>关于合作</h2><p>对认真、有意思的小项目保持开放。来信时可以简单介绍你的想法、时间安排，以及希望一起完成的事情。</p></section><section><h2>关于这个网站</h2><p>如果发现错字或遇到阅读问题，也欢迎告诉我。这个小站会慢慢生长。</p><a class="inline-link" href="#/about">了解这个小站</a></section></div></div>';
  }
  function aboutPage() {
    return '<div class="page about-page">' + titleMarkup('ABOUT THIS LITTLE SPACE', '关于这个小站', '给文字一个安静的地方，也给自己留一扇窗。') +
      '<div class="prose"><p>「' + esc(site.name) + '」是一座以文字为中心的个人网站。这里收集日常观察、阅读笔记与行走见闻，希望每一次路过，都能让人放慢一点。</p>' +
      '<h2>简单一点，长久一点</h2><p>这个小站喜欢清楚的文字、舒服的行距和恰到好处的留白。你可以按自己的节奏阅读，想离开时就轻轻合上。</p>' +
      (site.exampleContent ? '<h2>关于示例内容</h2><p>部分个人经历与文章仍为示例内容，会陆续替换。网站在当前浏览器保存阅读主题偏好；提交订阅申请时，邮箱会发送给小鸡用于订阅沟通。</p>' : '') +
      '<h2>灵感与致谢</h2><p>页面的信息结构和阅读氛围参考了<a href="https://anpingwhale.com/" target="_blank" rel="noopener noreferrer">许安平的个人博客 ↗</a>。本站采用原创文字与植物线稿，并加入适合这个小站的归档、搜索与阅读交互。</p>' +
      '<p>这一版的视觉参考了 VibeFather 的<a href="https://vibefather.ai/templates/personal-blog-website" target="_blank" rel="noopener noreferrer">Personal Blog Website</a>、<a href="https://vibefather.ai/templates/newsletter-landing-page" target="_blank" rel="noopener noreferrer">Newsletter Landing Page</a>与<a href="https://vibefather.ai/templates/copywriter-portfolio-website" target="_blank" rel="noopener noreferrer">Copywriter Portfolio Website</a>：借用文学杂志的留白、信笺的细节与文字的层次，保留属于这里的中文内容和阅读节奏。参考设计以 CC BY-NC 4.0 授权。</p></div>' +
      '<ul class="about-list"><li><span>写作与生活</span><span>保持好奇，慢慢生活。</span></li><li><span>最近更新</span><span>' + readDate(site.updated) + '</span></li><li><span>找到作者</span><span><a href="#/contact">给我写一封信 ↗</a></span></li></ul></div>';
  }
  function notFoundPage() {
    return '<div class="page error-page"><span class="error-number">404</span><h1 tabindex="-1">好像走到了一条小岔路。</h1><p>这篇文章还没有写好，或者地址已经改变。<br>没关系，回到首页重新逛逛吧。</p><a class="primary-button" href="#/">回到首页' + icon('arrow') + '</a></div>';
  }

  function routePage(firstLoad) {
    const route = location.hash.replace(/^#/, '') || '/';
    const splitAt = route.indexOf('?');
    let pathname;
    try { pathname = decodeURIComponent(splitAt === -1 ? route : route.slice(0, splitAt)); }
    catch (_) { pathname = '/not-found'; }
    const query = splitAt === -1 ? '' : route.slice(splitAt + 1);
    let markup;
    let section = 'home';
    let pageTitle = '';
    isArticle = false;
    if (pathname === '/' || pathname === 'main') markup = homePage();
    else if (pathname === '/writing') { markup = writingPage(query); section = 'writing'; pageTitle = '文章'; }
    else if (pathname === '/now') { markup = nowPage(); section = 'now'; pageTitle = '此刻'; }
    else if (pathname === '/subscribe') { markup = subscribePage(); section = 'subscribe'; pageTitle = '订阅来信'; }
    else if (pathname === '/contact') { markup = contactPage(); section = 'contact'; pageTitle = '联系'; }
    else if (pathname === '/about') { markup = aboutPage(); section = 'about'; pageTitle = '关于这个小站'; }
    else if (pathname.startsWith('/post/') && postMap.has(pathname.slice(6))) {
      const post = postMap.get(pathname.slice(6));
      markup = postPage(post); section = 'writing'; pageTitle = post.title; isArticle = true;
    } else { markup = notFoundPage(); section = ''; pageTitle = '页面未找到'; }
    currentRoute = pathname;
    main.innerHTML = markup;
    document.title = (pageTitle ? pageTitle + ' · ' : '') + site.name + '｜' + site.author;
    document.querySelectorAll('[data-nav]').forEach(function (link) {
      if (link.dataset.nav === section) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    document.querySelector('meta[name="description"]').content = isArticle ? postMap.get(pathname.slice(6)).excerpt : site.description;
    if (pathname === '/writing') renderArchive(false);
    if (!firstLoad) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      const heading = main.querySelector('h1');
      if (heading) heading.focus({ preventScroll: true });
    }
    updateScroll();
  }
  function showToast(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('visible');
    toastTimer = setTimeout(function () { toast.classList.remove('visible'); }, 2700);
  }
  async function copyText(text, success) {
    const focused = document.activeElement;
    const input = document.createElement('textarea');
    input.value = text;
    input.setAttribute('aria-label', '待复制内容');
    input.style.cssText = 'position:fixed;top:0;left:0;opacity:0;width:1px;height:1px';
    document.body.appendChild(input);
    input.focus();
    input.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (_) {}
    input.remove();
    if (focused) focused.focus({ preventScroll: true });
    if (copied) { showToast(success); return; }
    let timeout;
    try {
      if (!navigator.clipboard || !window.isSecureContext) throw new Error('Copy unavailable');
      await Promise.race([
        navigator.clipboard.writeText(text),
        new Promise(function (_, reject) { timeout = setTimeout(function () { reject(new Error('Copy timed out')); }, 1800); })
      ]);
      showToast(success);
    } catch (_) {
      showToast('未能自动复制，请选择文字或地址栏手动复制。');
    } finally {
      clearTimeout(timeout);
    }
  }
  function updateScroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = isArticle && max > 0 ? Math.min(100, scrollY / max * 100) + '%' : '0%';
    backTop.hidden = scrollY < 450;
  }
  function downloadRss() {
    let base;
    try { base = new URL(site.siteUrl || location.href); }
    catch (_) { showToast('请先配置有效的网站地址。'); return; }
    base.hash = ''; base.search = '';
    const baseUrl = base.href;
    const items = posts.map(function (post) {
      const url = baseUrl + postHref(post);
      const body = post.sections.map(function (section) {
        return (section.heading ? '<h2>' + esc(section.heading) + '</h2>' : '') +
          (section.paragraphs || []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
          (section.quote ? '<blockquote>' + esc(section.quote) + '</blockquote>' : '');
      }).join('');
      return '<item><title>' + esc(post.title) + '</title><link>' + esc(url) + '</link><guid isPermaLink="true">' + esc(url) + '</guid><pubDate>' + new Date(post.date + 'T08:00:00+08:00').toUTCString() +
        '</pubDate><category>' + esc(post.category) + '</category><description>' + esc(body) + '</description></item>';
    }).join('');
    const xml = '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>' + esc(site.name) + '</title><link>' + esc(baseUrl) +
      '</link><description>' + esc(site.description) + '</description><language>zh-CN</language>' + items + '</channel></rss>';
    const blob = new Blob([xml], { type: 'application/rss+xml;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl; link.download = 'letters-from-xiaoji.xml';
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(function () { URL.revokeObjectURL(objectUrl); }, 10000);
    showToast('RSS 快照已生成，包含 ' + posts.length + ' 篇文章。');
  }

  document.querySelectorAll('[data-site-name]').forEach(function (node) { node.textContent = site.name; });
  document.querySelectorAll('[data-site-subtitle]').forEach(function (node) { node.textContent = site.subtitle; });
  document.querySelectorAll('[data-author]').forEach(function (node) { node.textContent = site.author; });
  document.querySelector('.brand-sign').innerHTML = logoImage();
  document.querySelector('.wordmark').setAttribute('aria-label', site.name + '，返回首页');
  document.getElementById('copyright-year').textContent = site.updated.slice(0, 4);
  if (!site.exampleContent) document.querySelector('.footer-bottom small').hidden = true;
  window.addEventListener('hashchange', function () { routePage(false); });
  window.addEventListener('scroll', function () {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(function () { updateScroll(); scrollQueued = false; });
  }, { passive: true });
  window.addEventListener('resize', updateScroll);
  backTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    const heading = main.querySelector('h1');
    if (heading) heading.focus({ preventScroll: true });
  });
  document.querySelector('.skip-link').addEventListener('click', function (event) {
    event.preventDefault(); main.focus(); main.scrollIntoView({ block: 'start' });
  });
  document.addEventListener('keydown', function (event) {
    const focused = document.activeElement;
    if (event.key === '/' && currentRoute === '/writing' && !event.ctrlKey && !event.metaKey && !event.altKey &&
      !['INPUT', 'TEXTAREA', 'SELECT'].includes(focused.tagName) && !focused.isContentEditable) {
      event.preventDefault(); document.getElementById('article-search').focus();
    }
    if (event.key === 'Escape' && focused.id === 'article-search') {
      filters.query = ''; focused.value = ''; renderArchive();
    }
  });
  main.addEventListener('input', function (event) {
    if (event.target.id === 'article-search') { filters.query = event.target.value; renderArchive(); }
    if (event.target.id === 'subscriber-email') {
      event.target.removeAttribute('aria-invalid');
      document.getElementById('email-error').hidden = true;
      document.getElementById('subscribe-feedback').hidden = true;
    }
  });
  main.addEventListener('click', function (event) {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-category')) { filters.category = button.dataset.category; renderArchive(); }
    else if (button.hasAttribute('data-clear-search')) {
      filters.query = ''; filters.category = '全部';
      document.getElementById('article-search').value = ''; renderArchive();
      document.getElementById('article-search').focus();
    } else if (button.hasAttribute('data-random')) {
      const pool = filteredPosts();
      const candidates = pool.length ? pool : posts;
      if (candidates.length) location.hash = postHref(candidates[Math.floor(Math.random() * candidates.length)]).slice(1);
    } else if (button.hasAttribute('data-copy-article')) copyText(location.href, '文章链接已复制。');
    else if (button.hasAttribute('data-copy-email') && emailAddress) copyText(emailAddress, '邮箱地址已复制。');
    else if (button.hasAttribute('data-download-rss')) downloadRss();
  });
  main.addEventListener('submit', async function (event) {
    if (event.target.id !== 'subscribe-form') return;
    event.preventDefault();
    const form = event.target;
    if (form.dataset.sending === 'true') return;
    const input = form.querySelector('#subscriber-email');
    const value = input.value.trim();
    const error = document.getElementById('email-error');
    input.value = value;
    const feedback = form.querySelector('#subscribe-feedback');
    feedback.hidden = true;
    if (!value || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || !input.validity.valid) {
      error.textContent = '请填写完整的邮箱地址，例如 you@example.com。';
      error.hidden = false; input.setAttribute('aria-invalid', 'true'); input.focus(); return;
    }
    const consent = form.elements.consent;
    if (!consent.checked) {
      error.textContent = '请先勾选同意接收来信；你可以随时回复邮件退订。';
      error.hidden = false; consent.focus(); return;
    }
    error.hidden = true; input.removeAttribute('aria-invalid');
    const button = form.querySelector('button[type="submit"]');
    const label = button.innerHTML;
    form.dataset.sending = 'true'; form.setAttribute('aria-busy', 'true');
    button.disabled = true; input.disabled = true; consent.disabled = true;
    button.textContent = '正在提交…';
    const result = await mail.sendSubscription(site.subscriptionEndpoint || 'api/subscribe', {email:value,consent:true,website:form.elements.website.value});
    form.dataset.sending = 'false'; form.removeAttribute('aria-busy');
    button.disabled = false; input.disabled = false; consent.disabled = false; button.innerHTML = label;
    if (!form.isConnected) return;
    if (result.ok) {
      form.reset(); feedback.textContent = result.message; feedback.hidden = false;
    } else {
      error.textContent = result.message; error.hidden = false;
    }
  });
  routePage(true);
})();
