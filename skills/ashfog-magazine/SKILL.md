---
name: ashfog-magazine
description: 为 ASHFOG 独立杂志自主选题或改编作品，设计原创玩法、插画与中英双语叙事，制作可运行的互动特写，按需预览、验收或经授权发布。适用于雾里游乐场的互动样刊和新玩法创作。普通图文沿用仓库根发布规范。
---

# ASHFOG 独立杂志 2.1

**先想读者会做什么，做完能看见、听懂或重新理解什么。** 玩法可以从一句话、一个物件或一个习惯里长出来。读者可以改变画面，也可以只改变自己对开头的判断。没有指定形式时，自主选择最能表达题意的做法，允许发明新的交互。

## 从委托出发

- 在用户指定的工作副本定位 [ashfog/blog](https://github.com/ashfog/blog)，读根 `SKILL.md`、`site.config.json` 和 `editorial/article-policy.md`。项目路径均从仓库根算起。安装版与项目不一致时，先核对当前分支与最新 `main`，以本次目标版本的 `skills/ashfog-magazine/` 和实际组件为准。别覆盖本地改动。
- 「给我惊喜」可以自主选题、取舍、试验。只要方案就交付构思，想看作品就做到可读可玩的预览。上线需有对应授权，已明确要求测试通过后上线时直接执行。一次发刊授权只覆盖约定范围。
- 先按[选题与编辑](references/editorial.md)检查新意、依据与口吻。构思玩法时读[创意方向](references/creative-direction.md)，先找本期独有的动作，再看技术实现。用户已有明确构思时，优先实现它。

- 所有 ashfog 互动特写与普通文章统一署名 **Milo**：英文 **By Milo**，中文 **作者：Milo**。由 `site.config.json` 的 `articleAuthor.name` 统一控制，ASHFOG 仍为出版方。不在 Markdown 内另行添加作者字段，发布前验收双语署名。

## 选择适合这一期的材料

| 正在解决的问题 | 参考 |
| --- | --- |
| 怎样让读者亲自检验一个猜想 | [杯子与影子](examples/one-mug.md) |
| 怎样让分散的细节改变结尾 | [叙事与线索](references/storytelling.md) 和 [夜班便利店](examples/night-store.md) |
| 封面、正文插画与可操作区域怎样分工 | [视觉语言](references/visual-style.md) 和仓库 `editorial/illustration-style.md` |
| 选用、组合、扩展组件，或开发新机制 | [交互设计与实现](references/interaction-design.md) 和 [实际组件参数](references/blocks.md) |
| 中文和英文如何分别成立，又能得到相同反馈 | [双语编排](references/bilingual.md) |
| 怎样验证、上线、回访和沉淀经验 | [验收与交付](references/publishing.md) |

案例只记录已完成的选择。新一期可以跨越这些类别，也可以舍去其中的步骤。保留 ASHFOG 对日常细节的好奇心，允许每一期拥有不同的节奏和视觉世界。

现在也可用折叠信纸 `fold` 改变一句话的含义，用观察镜 `lens` 放大细节或揭开另一层图，用分支故事 `branch` 让选择改变阅读路线，或用纸带八音盒 `music` 让读者亲手改写一段旋律。纸编机 `weave` 可改变纸带上下交错的图案，打包篮 `pack` 用于有限容量内的选择与组合，庭院水渠 `channels` 可旋转地砖接通水流。按题意取舍，参数与示例见[组件手册](references/blocks.md)。

## 做出作品

把最容易失败的地方先做成可试的小段，验证动作是否真的产生预期的变化。实现时以 `src/lib/magazine.ts` 的当前约束为准。文章保持普通 Markdown，交互用 `interactions` 和单独成段的 `::play[id]`，禁止内嵌 HTML、脚本或任意组件路径。需要开发的玩法与已可用功能分开说明。

按根规范制作正文、配图及语言对。交付可运行版本前运行组件测试、整站构建和对应的双语验收，在浏览器实际操作。发布后核对正式站。给读者留下一处值得回看的细节，给委托人交代链接、结果、决定与未验证范围。

在仓库根运行 `node skills/ashfog-magazine/scripts/check-issue.mjs --list` 可查看当前互动作品库。每期收尾时判断本次经验是否会改变下一期的选择。值得复用时按[归档约定](references/publishing.md#归档与同步)更新相应记录，保留作品原貌和适用边界。
