# 现场与开发问题排错知识库

本仓库用于记录项目开发与现场调试中遇到的问题、原因分析及解决方案，方便后续快速检索和复用。

## 目录结构

- `INDEX.md`：Markdown 版总问题索引表
- `issues/`：单条问题详细记录，命名格式为 `ISS-XXX-简短标题.md`
- `docs/`：静态查询网页（可直接双击 `docs/index.html` 离线使用，或直接部署整个 `docs/` 目录到服务器/托管平台）
- `scripts/build-site.js`：将 `issues/*.md` 自动同步生成为 `docs/data/issues.js` 和 `docs/data/issues.json`

## 更新与发布查询网页

每次新增或修改 `issues/*.md` 后，运行一次：

```powershell
node scripts/build-site.js
```

即可刷新静态网页数据。部署 `docs/` 目录即可得到手机/外出现场可访问的查询链接：
- **公司内网服务器（最推荐，保护客户/现场信息）**：直接把 `docs/` 目录放到 Nginx / IIS / 静态文件服务器下。
- **云端静态托管（如 Cloudflare Pages / EdgeOne Pages / GitHub Pages）**：设置发布目录为 `docs`，即可获得手机与电脑可随时访问的链接。

## 常用分类

- `硬件与安装`（主机、板卡、供电、震动、线缆、散热等）
- `相机与采集`（相机掉线、丢帧、取图异常、网卡配置等）
- `显卡与算法`（显卡调用失败、显存异常、推理报错等）
- `软件与系统`（软件崩溃、系统配置、权限、依赖环境等）
- `网络与通信`（PLC、IO、串口、网口通信等）

## 单条记录模板

```markdown
---
id: ISS-XXX
title: 问题简短标题
date: YYYY-MM-DD
equipment: 设备型号（选填）
category: 分类
tags:
  - 关键词1
  - 关键词2
status: 已解决
---

# ISS-XXX：问题简短标题

## 基本信息
- **记录日期**：YYYY-MM-DD
- **设备型号**：
- **分类**：
- **关键词**：

## 问题现象

## 排查与原因分析

## 解决方案

## 排查要点（复用提示）
```
