# 灰域俱乐部

三角洲行动陪玩俱乐部的桌面预览站。包含服务大厅、俱乐部、陪玩档案、个人中心、灰域币钱包，以及全局、俱乐部和指定陪玩三种点单入口。

## 开发预览

使用 Node.js 22.12 或更新的版本。

```console
npm ci
npm run dev
```

打开 [本机预览](http://127.0.0.1:4178/#/)。

## 静态构建

```console
npm run build
npm run preview
```

将 `dist/` 作为静态站点发布目录。构建使用相对资源路径和 Hash 路由，支持 GitHub Pages 的仓库子路径。页面地址的路由部分以 `#/` 开头。

## 离线预览

```console
npm run build:offline
```

打开 `dist-offline/index.html`。如需自定义目录，先运行 `npm run build`，再运行 `node scripts/build-offline.mjs "输出目录"`。导出后保留整个目录结构，用 Chrome 或 Edge 打开即可。

## 业务配置

- `src/catalog.ts` 定义俱乐部、陪玩档案及既有服务。`src/demand-catalog.ts` 管理三级需求、可售组合、人数、规则与套餐报价。
- `src/commerce.ts` 定义计价、灰域币换算和充值档位。1 元对应 10 灰域币。
- 已支付订单、钱包流水、个人资料和收藏保存在当前浏览器。待支付草稿保存在当前会话。充值与支付均为本地预览流程，实付金额为 ¥0。
- Pages 工作流检查待授权原图是否齐备。暂缓上传的原图路径见 [待上传素材清单](pages-required-media.txt)，授权状态见 [图片素材记录](photo-credits.md)。
