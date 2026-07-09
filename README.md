# Wechat Article editor

微信公众号文章编辑器：用 Markdown 写稿，套用模板实时预览，一键复制到公众号后台，或同步到草稿箱。

[![Release](https://img.shields.io/github/v/release/delphuy/Wechat-Article-editor)](https://github.com/delphuy/Wechat-Article-editor/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/delphuy/Wechat-Article-editor)](https://github.com/delphuy/Wechat-Article-editor/stargazers)

## 功能

- **Markdown 编辑**：常见语法、导入 `.md`、粘贴截图、多图并排
- **72 套模板**：新粗野 / 极简 / 商务 / 文艺 / 科技 / 节庆，可调主题色、字号、行高等
- **AI 一键排版**：只调整标题层级、列表、空行等结构，不改写原文
- **一键复制**：输出微信兼容的内联样式 HTML，粘贴即用
- **同步草稿箱**：推送到公众号草稿（需配置 AppID / AppSecret，不会自动发布）
- **本地工作区**：打开文件夹读写 Markdown，并自动保存时间版本

## 桌面端安装包（Windows / macOS / Linux）

最新发布：[v1.0.3](https://github.com/delphuy/Wechat-Article-editor/releases/tag/v1.0.3)

| 平台 | 产物 | 下载 |
|------|------|------|
| Windows x64 | `Wechat-Article-editor-1.0.3-win-x64-setup.exe`、`...-portable.exe` | [Windows](https://github.com/delphuy/Wechat-Article-editor/releases/download/v1.0.3/Wechat-Article-editor-1.0.3-win-x64-setup.exe) |
| Linux x64 | `Wechat-Article-editor-1.0.0-linux-x64.tar.gz`、`...-linux-x64.zip` | [Linux](https://github.com/delphuy/Wechat-Article-editor/releases/download/v1.0.3/Wechat-Article-editor-1.0.0-linux-x64.tar.gz) |
| macOS | 暂未提供 | — |

> macOS 安装包需要从 macOS 环境编译，尚未提供；欢迎有条件的朋友帮忙出包（PR）。
桌面端调试：先 `npm run dev`，再另开终端 `npm run desktop:dev`。

## 本机编译 环境要求

- Node.js 20.9 或更高版本
- npm 或 pnpm

## 安装与启动

```bash
# 进入项目目录
cd Wechat-Article-editor

# 安装依赖
npm install

# 开发模式
npm run dev
```

浏览器打开 [http://localhost:3000](http://localhost:3000)，会自动进入编辑器。

Windows 也可双击根目录 `启动.bat` 一键启动。

```bash
# 生产构建与启动
npm run build
npm run start
```

## 使用

### 排版发布

1. 左侧编写或粘贴 Markdown（可导入本地 `.md` 文件）
2. 右侧选择模板，调整字号、行高、主题色等
3. 中间手机框预览效果
4. 点击顶栏「复制」，粘贴到[微信公众平台](https://mp.weixin.qq.com/)文章编辑器

### AI 排版

1. 打开 AI 配置，选择服务商（OpenRouter / OpenAI / Anthropic 兼容接口）
2. 填写 API 地址、API Key、模型名称（仅保存在当前浏览器本地）
3. 点击一键排版，结果会流式写回编辑区

AI 只整理 Markdown 结构，不删除内容、不增补事实、不润色文笔。

### 同步到公众号草稿箱

1. 打开「同步公众号」，填写 AppID、AppSecret、作者（本地保存）
2. 设置文章标题与封面后执行同步
3. 到公众号后台草稿箱预览，再手动发布

若提示 IP 不在白名单，可在弹窗内使用 IP 诊断，将出口 IP 加入微信后台白名单。

### 本地工作区

通过「打开文件夹」绑定本地目录后，可在列表中切换 Markdown 文件；保存时写回原文件，历史版本存于该目录下的 `.wechat-article-editor/versions/`。

## 项目结构

```
app/
  editor/                 # 编辑器页面
  api/
    ai-format/            # AI 排版与连通性测试
    openrouter-models/    # OpenRouter 模型列表
    wechat/               # 草稿同步、IP 诊断
  _components/            # UI 组件
  _hooks/                 # 业务 hooks
  _lib/                   # 常量、本地文件、发布适配
  template-engine.ts      # 模板与 Markdown 渲染
lib/
  site-config.ts          # 站点品牌与标题等常量
public/
  logo.png
  favicon.ico
```

## 技术栈

- Next.js 16（App Router）+ React 19 + TypeScript
- Tailwind CSS 4
- marked
- Vercel AI SDK（`@ai-sdk/openai`、`@ai-sdk/anthropic`）
- Biome

## 注意事项

- 微信公众号仅支持内联样式，本工具渲染结果已全部写入 `style=""`，便于直接粘贴。
- AI Key、公众号 AppSecret 只保存在浏览器本地；请求时临时经本机服务端转发，项目不落盘存密钥。
- 同步结果为草稿，正式发布需在微信公众平台手动操作。



## 常用命令

```bash
npm run dev            # Web 开发
npm run build          # Web 构建
npm run start          # Web 生产启动
npm run desktop:pack   # 桌面端多平台打包
npm run lint           # 代码检查
```

## 许可证

[MIT](./LICENSE) © delphuy

可自由使用、修改、商用，保留版权声明即可。详见 [LICENSE](./LICENSE)。

