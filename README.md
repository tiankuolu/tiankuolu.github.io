# 工程与思考

用 Markdown 编写文章和项目案例，在构建时生成独立的静态 HTML 页面。

## 本地运行

需要 Node.js 20 或以上版本。

```powershell
npm ci
npm run preview
```

访问终端给出的本地地址。修改 Markdown 后运行 `npm run build`，再刷新浏览器。

## 发布

网站地址为 [tiankuolu.github.io](https://tiankuolu.github.io/)。可以在 GitHub 浏览器界面编辑或新建 Markdown 文件。提交推送到 `main` 分支后，GitHub Actions 会自动构建并将 `dist/` 发布到 GitHub Pages。若走拉取请求，合并到 `main` 时才会更新线上网站。部署进度可以在仓库的 **Actions** 页查看。

## 更新内容

- 文章放在 `content/writing/`，项目案例放在 `content/projects/`。
- 首页署名、自我介绍和学习经历放在 `content/profile.json`。
- 复制一个现有文件作为模板。文件名用小写英文、数字和短横线，它决定文章地址。已经分享出去的地址应尽量保留。
- 每个文件顶部填写 `title` 和 `summary`。文章还需要 `kind`，可填「技术」「笔记」或「随笔」。
- 设置 `featured: true` 后会在首页精选区展示。用 `sample: true` 标记示例，发布正式文章时移除这行。
- 用 `[文章标题](/writing/文件名/)` 链接到其他文章，项目使用 `/projects/文件名/`。

标题使用思源宋体，正文使用思源黑体。字体文件和 SIL OFL 许可位于 `fonts/`。当前页面优先使用小字库，遇到其他常用简体字时会按需加载扩展字库，其余字符交给系统字体。
