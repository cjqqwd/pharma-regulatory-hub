# Pharma Regulatory Hub 自动更新包

## 当前能力
- 保留原网页四个板块与103项法规索引。
- GitHub Actions 每天09:30（北京时间）运行，抓取启用的监管机构公开列表，抽取带日期的药品相关链接，去重后写回 `index.html`。
- 新发现项目明确显示“自动发现，内容及适用性待人工核实”；不自动判断法规已生效。
- `data/sync-status.json` 记录运行时间和错误。单一站点失败不会抹去已有记录。

## 部署步骤（无需本地安装 Python）
1. 将压缩包解压后的文件及 `.github` 目录上传至一个 GitHub 仓库的根目录。
2. 仓库 Settings → Actions → General → Workflow permissions，允许 Read and write permissions。
3. Actions → Sync regulatory updates → Run workflow，查看日志及 `data/sync-status.json`。
4. Settings → Pages → Deploy from a branch → main / root；访问生成的 GitHub Pages 地址。之后每天自动同步并更新页面。
5. 如果要保留 SharePoint HTML 副本，需要额外部署同步 SharePoint 的 Microsoft Graph/Power Automate 流程；本包不会覆盖用户 SharePoint 文件。

## 重要限制
- 当前**已启用**：NMPA 药品公告、CDE 首页、上海药监局两个栏目。
- 其他已添加监管机构在 `data/sources.json` 中列为待适配；不能声称已经全部接通。必须针对每个站点核对结构、robots/使用条款、日期和链接后启用。
- 网站可能使用 JavaScript 动态加载、反爬虫或调整 DOM；通用解析器可能漏报。失败会在 `data/sync-status.json` 留痕。
- GitHub Actions 的计划任务执行时间可能延迟；仅部署为本地 HTML 时不会自动刷新。
- 首批2026年12月9条记录保留；自动发现条目需QA人工核实，特别是征求意见稿、实施日期、效力及适用范围。
- 生产部署建议再增加人工审核队列、告警、来源特定解析器和完整性检查。
