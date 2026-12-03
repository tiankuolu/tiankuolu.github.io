import { cp, mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { marked } from 'marked'

const root = new URL('./', import.meta.url)
const output = new URL('dist/', root)
const siteName = '工程与思考'
const kinds = ['技术', '笔记', '随笔']
const nav = [
  ['首页', '/'],
  ['项目', '/projects/'],
  ['写作', '/writing/'],
  ['关于', '/about/'],
]
const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char])

async function collection(section) {
  const folder = new URL(`content/${section}/`, root)
  const entries = await readdir(folder, { withFileTypes: true })
  const files = entries.filter((entry) => entry.isFile() && entry.name.endsWith('.md')).map((entry) => entry.name).sort()
  const directories = new Set(entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name))
  return Promise.all(files.map(async (name) => {
    const source = (await readFile(new URL(name, folder), 'utf8')).replace(/\r\n/g, '\n')
    const match = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
    const slug = name.slice(0, -3)
    if (!match || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error(`检查元数据和文件名：${name}`)
    }
    const meta = Object.fromEntries(match[1].split('\n').map((line) => {
      const separator = line.indexOf(':')
      if (separator < 1) throw new Error(`无效元数据：${name} / ${line}`)
      return [line.slice(0, separator), line.slice(separator + 1).trim()]
    }))
    if (!meta.title || !meta.summary || (section === 'writing' && !kinds.includes(meta.kind))) {
      throw new Error(`缺少标题、摘要或有效分类：${name}`)
    }
    const figures = `${slug}-figures`
    return {
      ...meta,
      url: `/${section}/${slug}/`,
      body: marked.parse(match[2]),
      figures: directories.has(figures) ? new URL(`${figures}/`, folder) : null,
    }
  }))
}

function layout({ title, description, section, body }) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escape(description)}">
  <title>${escape(title === siteName ? title : `${title} · ${siteName}`)}</title>
  <link rel="stylesheet" href="/fonts/type.css">
  <link rel="stylesheet" href="/site.css">
</head>
<body>
  <a class="skip-link" href="#main">跳到正文</a>
  <header class="site-header">
    <div class="shell header-inner">
      <a class="brand" href="/">${siteName}</a>
      <nav aria-label="主导航">${nav.map(([label, href]) =>
        `<a href="${href}"${section === href ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
    </div>
  </header>
  <main id="main"${section === '/' ? '' : ' class="shell"'}>${body}</main>
  <footer class="shell footer"><a href="/">${siteName}</a><a href="/writing/">浏览全部写作</a></footer>
</body>
</html>`
}

async function page(url, data) {
  const directory = new URL(url.slice(1), output)
  await mkdir(directory, { recursive: true })
  await writeFile(new URL('index.html', directory), layout(data))
}

function heading(title, intro) {
  return `<header class="page-heading"><h1>${escape(title)}</h1><p>${escape(intro)}</p></header>`
}

function entry(item, label = item.kind, titleTag = 'h3') {
  return `<li class="entry">
    <p class="entry-meta">${escape(label)}${item.sample === 'true' ? ' · 写作示例' : ''}</p>
    <${titleTag} class="entry-title"><a href="${item.url}">${escape(item.title)}</a></${titleTag}>
    <p class="entry-summary">${escape(item.summary)}</p>
  </li>`
}

function projectPreview(item, titleTag = 'h3') {
  return `<li class="project-preview">
    <a href="${item.url}">
      ${item.cover === 'site' ? `<span class="project-cover" aria-hidden="true">
        <span class="cover-sheet"><b>Markdown</b><i></i><i></i><i></i></span>
        <span class="cover-connector"></span>
        <span class="cover-browser"><span class="cover-toolbar"><i></i><i></i><i></i></span>
          <span class="cover-body"><b>工程与思考</b><span><i>项目</i><i>写作</i></span></span>
        </span>
      </span>` : ''}
      <${titleTag} class="entry-title">${escape(item.title)}</${titleTag}>
    </a>
    <p class="entry-summary">${escape(item.summary)}</p>
  </li>`
}

async function detail(item, section, label) {
  const technical = item.kind === '技术' ? ' document-technical' : ''
  await page(item.url, {
    title: item.title, description: item.summary, section,
    body: `<article class="document document-detail${technical}">
      <a class="back-link" href="${section}">返回${label}</a>
      ${heading(item.title, item.summary)}
      ${item.sample === 'true' ? '<p class="sample-note">写作示例</p>' : ''}
      <div class="prose">${item.body}</div>
    </article>`,
  })
  if (item.figures) {
    const directory = item.figures.pathname.split('/').at(-2)
    await cp(item.figures, new URL(`${item.url.slice(1)}${directory}/`, output), { recursive: true })
  }
}

const [projects, writings, profileSource] = await Promise.all([
  collection('projects'),
  collection('writing'),
  readFile(new URL('content/profile.json', root), 'utf8'),
])
const profile = JSON.parse(profileSource)
const featuredProjects = projects.filter((item) => item.featured === 'true')
const listedProjects = [...featuredProjects, ...projects.filter((item) => item.featured !== 'true')]
const featuredWritings = writings.filter((item) => item.featured === 'true')

async function prune(section, items) {
  const folder = new URL(`${section}/`, output)
  const kept = new Set(items.map((item) => item.url))
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const slug = entry.name
    if (entry.isDirectory() && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && !kept.has(`/${section}/${slug}/`)) {
      await unlink(new URL(`${slug}/index.html`, folder)).catch((error) => {
        if (error.code !== 'ENOENT') throw error
      })
    }
  }
}

await mkdir(output, { recursive: true })
await Promise.all([
  cp(new URL('site.css', root), new URL('site.css', output)),
  cp(new URL('fonts/', root), new URL('fonts/', output), { recursive: true }),
  cp(new URL('images/', root), new URL('images/', output), { recursive: true }),
])
await Promise.all([
  page('/', {
    title: siteName, description: profile.intro, section: '/',
    body: `<section class="site-intro">
      <div class="shell site-intro-inner">
        <div class="site-intro-copy">
          <h1>${escape(profile.name)}</h1>
          <p>${escape(profile.intro)}</p>
          <a class="intro-link" href="#featured-writing">阅读精选写作 <span aria-hidden="true">↓</span></a>
        </div>
        <img class="site-intro-image" src="/images/engineering-workbench.webp" width="1200" height="800" alt="" fetchpriority="high">
      </div>
    </section>
    <div class="shell home-content">
    <section class="home-section" aria-labelledby="featured-writing">
      <div class="section-heading"><h2 id="featured-writing">精选写作</h2><a href="/writing/">全部写作</a></div>
      <ul class="entries">${featuredWritings.map((item) => entry(item)).join('')}</ul>
    </section>
    <section class="home-section" aria-labelledby="education">
      <div class="section-heading"><h2 id="education">学习经历</h2></div>
      <ul class="education-list">${profile.education.map(({ period, school, field }) =>
        `<li><p class="education-period">${escape(period)}</p>
          <div><h3>${escape(school)}</h3><p>${escape(field)}</p></div></li>`).join('')}</ul>
    </section>
    ${featuredProjects.length ? `<section class="home-section" aria-labelledby="featured-projects">
      <div class="section-heading"><h2 id="featured-projects">代表项目</h2><a href="/projects/">所有项目</a></div>
      <ul class="projects">${featuredProjects.map((item) => projectPreview(item)).join('')}</ul>
    </section>` : ''}
    </div>`,
  }),
  page('/projects/', {
    title: '项目', description: '工程项目的背景、实现、取舍与验证。', section: '/projects/',
    body: `${heading('项目', '工程项目的背景、实现、取舍与验证。')}
      <ul class="projects project-index">${listedProjects.map((item) => projectPreview(item, 'h2')).join('')}</ul>`,
  }),
  page('/writing/', {
    title: '写作', description: '技术文章、学习笔记和个人随笔。', section: '/writing/',
    body: `${heading('写作', '技术文章、学习笔记和个人随笔。')}
      <div class="writing-index">
      <nav class="category-nav" aria-label="写作分类">${kinds.map((kind, index) =>
        `<a href="#category-${index}">${kind}</a>`).join('')}</nav>
      <div>${kinds.map((kind, index) => {
        const items = writings.filter((item) => item.kind === kind)
        return `<section class="writing-section" id="category-${index}"><h2>${kind}</h2>
          ${items.length ? `<ul class="entries">${items.map((item) => entry(item)).join('')}</ul>` :
            '<p>暂无公开内容。</p>'}</section>`
      }).join('')}</div>
      </div>`,
  }),
  page('/about/', {
    title: '关于', description: '关于工程与思考。', section: '/about/',
    body: `<article class="document">${heading(`关于 ${profile.name}`, profile.intro)}
      <div class="prose"><p><a href="/projects/">项目</a>记录问题、实现和验证。<a href="/writing/">写作</a>收录技术文章、学习笔记与个人随笔。</p>
      <p><a href="/#education">查看学习经历</a></p></div></article>`,
  }),
  ...projects.map((item) => detail(item, '/projects/', '项目')),
  ...writings.map((item) => detail(item, '/writing/', '写作')),
])
await Promise.all([prune('projects', projects), prune('writing', writings)])

console.log(`Generated ${4 + projects.length + writings.length} pages in ${fileURLToPath(output)}`)
