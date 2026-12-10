# 贡献指南

感谢关注本项目！欢迎通过 Issue 反馈问题、提交 Pull Request。

## 开发环境

```bash
npm install
npm run dev
```

## 提交前请确保

```bash
npm run typecheck   # 类型检查通过
npm test            # 全部测试通过
npm run build       # 构建成功
```

## 约定

- 提交信息使用中文或英文均可，建议格式：`feat: xxx` / `fix: xxx` / `docs: xxx`
- 新功能请附带对应的单元测试（`src/tests/`）
- 涉及渲染效果（模板/排版）的改动，建议附截图说明
- 不要提交密钥、真实客户数据或大体积二进制文件

## 反馈问题

请附上：复现步骤、期望结果、实际结果、浏览器版本；渲染问题请附截图。
