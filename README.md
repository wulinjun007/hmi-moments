<div align="center">

# 座舱瞬间 · HMI MOMENTS

**一屏，一个座舱瞬间。**

从 HMI Atlas 的 97 条座舱交互模式里，挑出 12 个值得被看见的瞬间。  
一屏一张高清影像，只讲一件事。

[在线浏览](https://wulinjun007.github.io/hmi-moments/)　·　[完整 HMI Atlas](https://linjunwu985-alt.github.io/hmi-pattern-library/)　·　[GitHub](https://github.com/linjunwu985-alt)

</div>

---

## 设计参考

设计语言参考 [LINJUN · 个人博客与作品集](https://wulinjun007.github.io/linjun-blog/) 及其源码（[wulinjun007/linjun-blog](https://github.com/wulinjun007/linjun-blog)）中的 **Cobalt Kinetic Minimalism**：

- 深蓝夜空、钴蓝地平线、透视点阵穹顶、细线轨道与卫星；
- 居中的大字号主张、玻璃胶囊按钮、左侧刻度尺、右侧进度轨道与悬浮圆形索引；
- 自托管 Roboto Variable + 系统中文字体，全站零第三方脚本与外部字体请求；
- 滚动揭示、悬停与按压缩放等克制动效，并完整支持 `prefers-reduced-motion`。

与参考站不同的是：本站以**真实摄影**作为每一屏的叙事主体，不使用自绘插画或程序化封面；版式上采用一屏一个故事的滚动分镜，让画面先说话，文字只保留一句核心判断。

## 内容结构

| 区块 | 说明 |
| --- | --- |
| Hero | 交互式 Cobalt Horizon 主视觉：星空、轨道、点阵地平线；标题关键词自动轮换（一段路 / 一束光 / 一次充电 / 一句追问 / 一次接管） |
| 12 个瞬间 | 每个整屏只讲一个座舱瞬间：高清影像 + 一句主张 + 一句话解释 + 模式编号 / 风险预估 / 完整模式卡入口 |
| 精品索引 | 打开 97 条模式全量索引：支持关键词搜索与 14 个领域筛选；12 个影像瞬间在页内跳转，其余模式在新标签打开 HMI Atlas 设计卡 |
| 收尾 | 回到完整 HMI Atlas、打开索引、回到顶部；页脚保留影像与内容来源 |

12 个瞬间对应模式：`HMI-001` 首页、`HMI-003` 导航、`HMI-028` 充电、`HMI-037` 接管提醒、`HMI-044` 多屏联动、`AGT-005` 澄清、`HMI-051` 通知、`HMI-064` 蓝牙、`HMI-013` 空调、`HMI-058` 用户账户、`HMI-074` 系统降级、`HMI-009` 视频。

## 交互

- 滚轮或触控板：CSS `scroll-snap` 一屏一停；
- 键盘：`↑` `↓` / `PageUp` `PageDown` / `Home` `End` 整屏翻页；
- 索引：`/` 或 `⌘K`（`Ctrl+K`）打开，`Esc` 关闭；
- 深链接：`#story-1` 至 `#story-12`、`#closing` 可直接分享；
- 右侧进度轨道可点击跳转；移动端照片按竖屏重新取景。

## 影像来源与授权

全部 13 张照片来自 [Pexels](https://www.pexels.com/)，遵循 [Pexels License](https://www.pexels.com/license/)（可免费使用，无需署名；本站仍保留摄影师署名）。图片已下载并压缩为本地 WebP（1920 宽 + 960 宽），不依赖外链热图。

| 用途 | Pexels 照片 | 摄影师 |
| --- | --- | --- |
| 01 上车的第一秒 | [17109081](https://www.pexels.com/photo/17109081/) | Erik Mclean |
| 02 隧道里，定位丢了 | [14407492](https://www.pexels.com/photo/14407492/) | Maarten Marx |
| 03 插枪了，就充上了吗 | [36339137](https://www.pexels.com/photo/36339137/) | Sasha Vukovic |
| 04 请接管车辆 | [1397751](https://www.pexels.com/photo/1397751/) | Malte Luk |
| 05 信息，该放在哪块屏 | [34647489](https://www.pexels.com/photo/34647489/) | Michał Robak |
| 06 “调高一点”，调哪里 | [27015075](https://www.pexels.com/photo/27015075/) | khezez |
| 07 一条提醒，什么时候该出现 | [23319099](https://www.pexels.com/photo/23319099/) | Erik Mclean |
| 08 连上了，为什么没声音 | [36812485](https://www.pexels.com/photo/36812485/) | Vitaly Gariev |
| 09 22.5°，刚刚好的默契 | [4956901](https://www.pexels.com/photo/4956901/) | Mike Bird |
| 10 这是谁的车 | [7192148](https://www.pexels.com/photo/7192148/) | Erik Mclean |
| 11 看不见的时候，别假装看得见 | [10470487](https://www.pexels.com/photo/10470487/) | Lukas Rodriguez |
| 12 停车之后，影院开场 | [10385228](https://www.pexels.com/photo/10385228/) | cottonbro studio |
| 收尾 一屏，一个瞬间 | [39750798](https://www.pexels.com/photo/39750798/) | Saul Bandera Brotheridge |

模式内容来自独立研究项目 **HMI Atlas**（[linjunwu985-alt/hmi-pattern-library](https://github.com/linjunwu985-alt/hmi-pattern-library)）。风险等级 L0–L3 仅用于人因风险初筛，与驾驶自动化等级及 ASIL 无关。本站与照片中出现的汽车品牌、Pexels 均无隶属关系。

## 本地预览

无需构建工具或外部依赖，在仓库根目录启动任意静态服务器即可：

```sh
python3 -m http.server 8773 --bind 127.0.0.1
# 打开 http://127.0.0.1:8773/
```

## 文件结构

```text
index.html            页面外壳：导航、Hero、影像容器、收尾、索引弹窗
styles.css            Cobalt Kinetic 样式、响应式与动效
hero.js               Hero 点阵地平线 Canvas（星空 / 轨道 / 点阵 / 鼠标与点击反馈）
app.js                影像渲染、滚动状态、键盘翻页、索引搜索与筛选、深链接
data.js               12 个瞬间 + 97 条模式索引（由 HMI Atlas 数据生成）
favicon.svg           站点图标
assets/fonts/         Roboto Variable（latin / latin-ext，WOFF2）
assets/photos/        13 组 WebP 影像（1920w 与 960w）
assets/og-cover.jpg   社交分享封面（1200×630）
```

## 部署

站点是纯静态文件，GitHub Pages 从 `main` 分支根目录发布即可（已包含 `.nojekyll`）。当前线上地址：[wulinjun007.github.io/hmi-moments](https://wulinjun007.github.io/hmi-moments/)。如需发布到其他账号或仓库，将本目录全部文件推送到目标仓库的默认分支，并在仓库 Pages 设置中选择 **Deploy from a branch → main / (root)**。
