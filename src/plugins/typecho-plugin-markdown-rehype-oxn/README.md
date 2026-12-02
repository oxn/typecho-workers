# Markdown Rehype OXN

独立的前端文章增强插件。Markdown 解析和 HTML 清理仍由系统核心负责，插件不接管 Markdown 解析、不注册 `content:content` 过滤器，也不访问或写入数据库。插件仅注册一个 `content:markdown` 过滤器，用于保护 TeX 公式中的反斜杠，避免核心 Markdown 解析时破坏公式内容；文章 HTML 输出后，再由插件增强公式、流程图、代码高亮和图片预览。

## 功能
- **数学公式**：KaTeX 自动识别 `$...$`、`$$...$$`、`\\(...\\)`、`\\[...\\]`。
- **Mermaid**：识别 `pre > code.language-mermaid`，生成明暗两套流程图，保留原有 `pre` 内的主题复制控件，并支持主题明暗切换。
- **代码高亮**：Refractor 5 语言注册表。只替换现有 `code` 子节点，不替换 `pre`，不创建或移除复制按钮。
- **BlurHash 图片预览**：识别图片完整 URL fragment 中的 `blurhash`、`width`、`height` 参数，使用插件本地解码器生成低分辨率占位图；原图加载完成后替换为清晰图片。未携带有效 `blurhash` 参数的图片不处理。
- **图片懒加载**：独立开关，默认开启。图片先显示 BlurHash，占位图接近视口（提前 300px）时才请求原图；关闭后仍显示 BlurHash，但立即请求原图。仅处理文章正文和独立页面的 BlurHash 图片。

## 独立开关与资源加载方式
插件设置分别提供数学公式、Mermaid、代码高亮和 BlurHash 功能开关，并提供独立的图片懒加载开关及“资源加载方式”选项：

- **按需加载（默认）**：浏览器只检测后台已开启的功能；检测到对应内容后，才加载该功能所需的 CSS 和运行时。公式使用独立的文本节点 TreeWalker 检测，找到公式即可提前结束；Mermaid、代码高亮和 BlurHash 分别使用独立的选择器检测。未开启的功能不会执行检测，也不会加载或渲染对应资源。普通文章不会下载用不到的增强资源。
- **全量加载**：不检测文章内容；只要某项功能开关已启用，就直接加载该功能对应的 CSS 和运行时。省去内容检测，但普通文章也可能下载并执行实际用不到的资源。

关闭的功能在两种模式下都不会加载对应运行时。依赖由本地 workspace 构建，不使用 CDN。

## 运行机制
通过 `archive:footer` 加载轻量主入口。按需模式在文章正文和独立页面的内容根节点中检测：`.warm-prose`、`.toc-content`、`[itemprop="articleBody"]`。公式、Mermaid、代码高亮和 BlurHash 使用相互独立的检测函数；每项只在对应开关开启时检测，全部关闭时不执行这些检测。公式检测使用 TreeWalker，Mermaid、代码高亮和 BlurHash 使用各自的 DOM 选择器，不把不同功能的判断合并到同一个遍历中。检测到内容后才加载对应功能包；全量模式不做内容检测，直接初始化所有已开启功能。支持 InstantClick 页面切换及重复初始化。

图片处理链路：系统核心 `src/lib/markdown.ts` 在清理 HTML 时会从图片 URL 中提取有效的 `width`、`height`，写入 `<img>` 属性，但保留完整原始 `src`，包括 `#blurhash=...` fragment 和尺寸参数；随后插件在 `archive:footer` 阶段识别文章正文/独立页面中的 BlurHash 图片，将原始地址保存到 `data-oxn-blurhash-src` 并设置透明占位图，客户端运行时再按懒加载设置解码 BlurHash、请求原图并完成替换。核心不会提前删除 BlurHash 参数，因此插件能够取得完整数据。

### 与 OXN 主题图片优化参数的关系

- **开启 BlurHash 占位图**：带有 BlurHash 标记的图片由插件保存并恢复原始图片 URL。恢复真实图片时不会再补上 OXN 主题设置的图片优化参数，因此最终真实图片 URL 不会带上主题配置的参数，例如 `?quality=80&width=500`。
- **关闭 BlurHash 占位图**：图片不再经过插件的 BlurHash 原图恢复流程，继续使用 OXN 主题自身的图片优化逻辑，最终图片 URL 会带上主题设置的优化参数。
- 上述区别针对带 BlurHash 标记的图片；没有 BlurHash 标记的图片不经过插件的 BlurHash 处理。

### 无障碍减少动态效果设置与 Mermaid 兼容

OXN 主题原有的减少动态效果（`prefers-reduced-motion: reduce`）CSS 会统一限制主题内元素及其伪元素的动画和过渡效果。这组全局规则可能干扰 Mermaid 流程图的显示。若使用原主题配套的 Markdown Rehype OXN 插件，建议将主题 CSS 中原有的对应规则替换为下面这一版：

原主题规则：

```css
@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }

  .warm-theme *,
  .warm-theme *::before,
  .warm-theme *::after {
    scroll-behavior: auto !important;
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
  }
}
```

建议替换为：

```css
@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }

  .warm-theme * {
    scroll-behavior: auto !important;
    animation: none !important;
    transition: none !important;
  }

  .warm-theme .oxn-mermaid-render,
  .warm-theme .oxn-mermaid-render * {
    scroll-behavior: revert !important;
    animation: revert !important;
    transition: revert !important;
  }
}
```

修改后，主题其他区域仍遵循用户的减少动态效果偏好；仅对 `.oxn-mermaid-render` 流程图区域及其内部元素恢复原有动画和过渡属性，避免主题的全局无动画规则影响 Mermaid 的显示。请替换原有规则，不要将两套规则同时保留。

浏览器运行时源码位于本插件的 `client/src/`，插件自己的 `scripts/build-client.mjs` 负责生成 `client/dist/`。本插件提供的 Astro 构建集成会在 `astro build` 和 `astro dev` 的配置阶段先执行该脚本，再加载插件入口，因此干净环境只要安装了项目构建依赖，便不依赖 Bun 是否执行 workspace 的 `postinstall`。也可以在插件目录执行 `bun run build:client` 手动构建。KaTeX 字体会内嵌到插件生成的 CSS 中。运行时由插件自己的 `route:request` 路由（`/__plugin-assets/`）提供，不写入 `public/`。

不修改主题、其他插件、数据库或 Markdown 核心解析流程。资源源码、构建脚本和生成目录均位于本插件目录；`client/dist/` 是本插件构建生成目录。


## 懒加载与动态内容更新

- Mermaid 使用 `IntersectionObserver` 观察即将进入视口的流程图，提前量为 `300px`；进入观察范围后再加载/执行对应渲染流程。渲染完成后停止观察，避免重复渲染。
- 不通过 scroll 事件反复扫描流程图。
- 首次加载检测上述内容根节点；后续 AJAX 新增内容只将新增片段对应的内容 root 传入检测，不重新扫描整个 `.post-content`。
- InstantClick 切换页面后继续检测新页面内容。运行时的选择器、观察器和状态由本插件独立维护。
- 上述动态检测也负责发现新增片段中的 BlurHash 图片；只检测新增片段，不因 AJAX 更新而重新扫描整篇文章。各功能资源仍按页面实际内容及后台开关按需加载。
