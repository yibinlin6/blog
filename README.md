# Blog · 林熠彬

**博客**　<https://blog-94s.pages.dev/><br>
**个人主页**　<https://yibinlin6.github.io/>

我在这里整理学习笔记，分享做项目时遇到的问题和解决办法，偶尔也写写篮球赛后的感想。

[按时间浏览博文](https://blog-94s.pages.dev/blog/) · [订阅 RSS](https://blog-94s.pages.dev/rss.xml)

## 写博文

在 [src/content/blog/](src/content/blog/) 下新建 Markdown 或 MDX 文件。文件名会成为博文网址的一部分。在文件开头用以下格式填写标题、摘要和发布日期。

```yaml
---
title: 第一篇学习笔记
description: 记录今天学到的一个概念和一个例子。
pubDate: 2026-12-13
category: notes
---
```

`category` 可选，支持 `life`（生活）、`notes`（学习笔记）和 `tech`（技术文档）。省略时默认归入「生活」。封面和更新日期等字段见 [内容配置](src/content.config.ts)。

## 本地预览

使用 Node.js 22.12.0 或更高版本。在仓库根目录运行以下命令。

```sh
npm ci
npm run dev
```

打开终端显示的本地地址。要预览发布版本，先运行 `npm run build` 生成 `dist/`，再运行 `npm run preview`。

博客使用 Astro 构建，由 Cloudflare Pages 从 `main` 分支自动部署。最初的 Astro 博客模板参考了 [Bear Blog](https://github.com/HermanMartinus/bearblog/)。
