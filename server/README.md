# 自部署抠图服务

基于 [rembg](https://github.com/danielgatis/rembg) 的轻量 HTTP 服务，为前端「自动抠图」提供 `POST /removebg` 接口（无需任何 API Key）。

## 安装与启动

```bash
pip install -r requirements.txt
python rembg-server.py
```

- 监听端口：`7000`（环境变量 `REMBG_PORT` 可改）
- 默认模型：`isnet-general-use`（环境变量 `REMBG_MODEL` 可改，可选 `u2net`、`birefnet-general` 等）
- 模型文件首次运行时自动下载到 `U2NET_HOME` 指定目录（默认 `~/.u2net`）

示例：

```bash
# Windows
set U2NET_HOME=D:\rembg\models
python rembg-server.py

# Linux / macOS
U2NET_HOME=./models python rembg-server.py
```

## 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/health` | 健康检查，返回已加载模型 |
| POST | `/removebg` | multipart 字段 `image_file`（可选 `model`），返回透明底 PNG |

```bash
curl -F "image_file=@product.jpg" http://localhost:7000/removebg -o out.png
```

## 前端接入

应用内「服务设置 → 自动抠图服务 → 自部署 rembg」，端点填 `http://localhost:7000/removebg` 即可。

## 硬件建议

CPU 即可运行（每张约 2~5 秒）；有 NVIDIA 显卡时可安装 `onnxruntime-gpu` 显著提速。
