# 天空来信 · Magical gold

基于 Astro 的静态博客。页面、文章、搜索索引、RSS 全文和站点地图都会生成在 `dist/`。

## 在本机预览

使用 Node.js 22.12 及以上版本和 pnpm 9.14.4。首次安装运行 `pnpm install --frozen-lockfile`。

| 命令 | 用途 |
| --- | --- |
| `pnpm dev` | 开发预览，保存后刷新 |
| `pnpm new-post "文章名称"` | 在文章目录创建 Markdown 草稿文件 |
| `pnpm build` | 构建静态站点 |
| `pnpm check` | 检查脚本语法，构建后核对文章、订阅、搜索、个人链接和封面 |
| `pnpm preview` | 在本机预览已构建的站点 |

## 维护内容

- 在 `src/content/posts/` 保存 Markdown 和 MDX 文章，正文配图可以继续放在文章的相邻目录。移动文件、重命名文件或上级目录会改变文章网址。
- 新文章默认设置为 `draft: false`。需要暂缓公开时，请改为 `draft: true`。带有非空 `password` 的文章也会从生成的网页、订阅和搜索索引中排除。源码仓库的可见性独立于网站。
- 编辑 `src/content/spec/about.md` 和 `friends.mdx` 修改关于我和友链申请。留言板暂时关闭，旧地址跳转到关于我。留言说明保存在 `src/content/spec/guestbook.md`，在 `src/config/site.mjs` 将 `guestbookEnabled` 改为 `true` 即可恢复页面和入口。评论服务需另行配置。
- 在 `src/config/site.mjs` 维护域名、作者、联系方式和文章默认许可。标签和分类取自文章头部的 `tags` 与 `category`。
- 封面与明信片的顺序和出处保存在 `src/config/gallery.mjs`。样式、交互、字体及网页图片在 `public/sky/`。更换封面时请一起调整缩略图和对应的渐变色。
- [图源及说明](./SOURCES.md)列出本地预览用图。上线前请核对公开使用许可。字体授权随字体文件保存在 `public/sky/type/`。

项目保留现有的 GitHub Pages 发布工作流。推送到 `master` 会触发部署。`design-previews/` 用于本机预览和备份，已加入 Git 忽略列表。
