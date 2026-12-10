# 货盘生成器 Pallet Studio

[![CI](https://github.com/lijd2024/PalletAutoGenerator/actions/workflows/ci.yml/badge.svg)](https://github.com/lijd2024/PalletAutoGenerator/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A518-brightgreen)](package.json)

面向外贸场景的**货盘 / 产品报价图生成器**：上传产品图片、填写规格与报价，自动排版美化成可发给客户的报价图，支持预览与导出 PDF / 图片（可自填汇率生成美金英文版）。

<div align="center">
  <img src="docs/screenshots/editor.png" width="62%" alt="编辑与实时预览" />
  <p><sub>编辑器 · 实时预览 · 自定义模板</sub></p>
</div>

## 功能特性

- **产品管理**：搜索、系列筛选、多规格 SKU（价格阶梯、装箱量、箱规）、数据本地持久化 + 一键备份恢复
- **模板系统**
  - 内置 5 种配色 × 3 种版式，规格行数自适应分页（紧凑档 / 多页续表）
  - **可视化模板设计器**：上传背景图，拖拽创建占位区域（主标题、色卡、报价表、卖点组等 12 种内容槽位），实时所见即所得
  - 内容自适应：文字/表格自动缩放适配区域，杜绝溢出裁剪
- **双语内容**：中文 / 英文双字段，AI 一键生成英文版；导出币种联动语言（人民币 → 中文版，美金 → 英文版）
- **图片处理**：多图上传、主图管理、颜色/规格各自配图；自动抠图（自部署 rembg 或 remove.bg 云服务）
- **AI 文案**：OpenAI 兼容接口生成英文卖点（未配置时内置规则引擎兜底）
- **导出**：高清 PNG（多页）、整本 PDF（含封面与目录）、自填汇率与取整规则生成美金版

## 截图

| 列表 | 导出美金英文版 |
| --- | --- |
| ![列表](docs/screenshots/list.png) | ![导出](docs/screenshots/export.png) |

## 快速开始

```bash
npm install
npm run dev        # http://localhost:5173
```

数据保存在浏览器本地（localStorage + IndexedDB），可在「服务设置」中导出备份文件。

## 自部署自动抠图（可选）

默认关闭；在「服务设置 → 自动抠图服务」选择自部署端点后启用。

```bash
pip install -r server/requirements.txt
python server/rembg-server.py        # 模型首跑自动下载到 $U2NET_HOME
```

服务监听 `http://localhost:7000/removebg`，模型与硬件要求见 [server/README.md](server/README.md)。也可以直接填 remove.bg 的 API Key 使用云服务。

## 开发

```bash
npm run typecheck    # 类型检查
npm test             # 118+ 单元/组件测试（Vitest）
npm run build        # 生产构建
npm run dev &        # 先启动 dev server 后可运行：
npm run test:e2e     # 真实浏览器 E2E（Playwright + 本机 Edge/Chrome）
```

技术栈：React 18 · TypeScript · Vite · Vitest · Playwright · html2canvas-pro · jsPDF · IndexedDB。

## 目录结构

```
src/
  components/     # 编辑器 / 模板设计器 / 渲染引擎 / 导出对话框
  lib/            # 价格换算、分页、自适应排版、国际化、存储、备份
  tests/          # Vitest 单元与组件测试
scripts/          # Playwright E2E 脚本
server/           # 自部署 rembg 抠图服务
```

## Roadmap

- [ ] 设计器撤销 / 重做、栅格吸附
- [ ] 模板导入导出与分享
- [ ] 服务端批量渲染（Playwright 服务）
- [ ] 多语言界面（i18n 框架）

## 贡献

欢迎 Issue 与 PR，见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## License

[MIT](LICENSE) © 2026 lijd2024
