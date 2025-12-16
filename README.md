# LessTap - Bookmark Tab Manager

Chrome extension for managing and visualizing bookmarks with a beautiful new tab page featuring Bing daily wallpapers.

## ✨ Features

- 📑 **Smart Bookmark Management** - Organize bookmarks into collections
- 🔍 **Fast Search** - Quickly find any bookmark
- 🎨 **Beautiful UI** - Modern, responsive design with dark mode
- 🖼️ **Bing Daily Wallpaper** - Stunning backgrounds that change daily
- ⚡ **High Performance** - Loads in under 500ms
- ♿ **Accessible** - Full keyboard navigation and screen reader support
- 📊 **Visit Tracking** - See your most frequently visited bookmarks

## Development

### Prerequisites

- Node.js 18+
- npm or yarn

### Setup

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Package extension
npm run package
```

### Loading the Extension

1. Build the extension: `npm run build`
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode"
4. Click "Load unpacked"
5. Select the `dist` folder

## Project Structure

```
├── public/
│   └── manifest.json       # Extension manifest (Manifest V3)
├── src/
│   ├── background/         # Background service worker
│   ├── popup/              # Popup UI
│   ├── newtab/             # New tab page UI
│   ├── test/               # Test setup and utilities
│   └── index.css           # Global styles with Tailwind
├── popup.html              # Popup entry point
├── newtab.html             # New tab entry point
└── vite.config.ts          # Vite configuration
```

## Tech Stack

- React 18 + TypeScript
- Vite (build tool)
- Tailwind CSS (styling)
- Vitest + fast-check (testing)
- Chrome Extension Manifest V3

## Testing

- Unit tests: `npm test`
- Watch mode: `npm run test:watch`
- Property-based tests use fast-check library

## CI/CD

项目使用 GitHub Actions 自动构建和打包扩展：

- **自动触发**：推送到 `main`/`master` 分支或创建 Pull Request 时自动运行
- **构建流程**：安装依赖 → 运行测试 → 构建扩展 → 打包为 zip 文件
- **自动发布**：创建以 `v` 开头的标签（如 `v1.0.0`）时自动创建 GitHub Release
- **下载构建产物**：在 GitHub Actions 页面可以下载打包好的扩展文件

### 手动触发

在 GitHub 仓库的 Actions 页面可以手动触发构建流程。

### 创建 Release

```bash
# 创建并推送标签
git tag v1.0.0
git push origin v1.0.0
```

这将自动触发构建并创建 GitHub Release，包含打包好的扩展文件。

## Requirements

See `.kiro/specs/bookmark-tab-manager/requirements.md` for detailed requirements.
