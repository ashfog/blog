# AshFog 插画风格指南 / Illustration Style Guide

这份指南用于 AshFog Playroom 的文章封面和原创正文插图。统一的是材质、用色方式和视线组织，不是每张图都套用同一构图或同一配色。开始生成前先看下方参考，并从文章里挑一个具体物件、动作或问题。

## 基准图

- **首选参考：[《留十分钟，走一段没有目的地的路》封面](../public/images/articles/a-walk-without-a-destination/cover.webp)。** 看黄昏的紫色、橘灯倒影、层叠路面与纸张纹理。借用画面语言，不重复街灯、弯路或水坑。
- **室内参考：[《一只杯子，三个影子》封面](../public/images/articles/one-mug-three-shadows/cover.webp)。** 一只杯子、一束光、一条很长的影子，缩小后也能读出主题。用它判断小封面的辨识度，不把台灯当作固定标识。

## 视觉原则

| 要素 | 默认做法 |
| --- | --- |
| 材质 | 多层剪纸轮廓、丝网印刷或 Risograph 的细颗粒与轻微油墨错位。纹理顺着光和纸面，不用整幅均匀滤镜。 |
| 色彩 | 通常从暮紫与炭黑偏梅紫起步，用橘黄、橘红或琥珀给主光。酸青柠只在需要时点一点；严肃题材可以完全不用。饮食和日景可以换主色，保留少色套印、冷暖层次。 |
| 构图 | 一眼读得出的主体，一条视线，留一点空气。先定前、中、后景，再加纹理；缩到小卡片仍能看出主题。构图和剪影随故事换，不重复上一期。 |
| 气质 | 有一点奇想，像一帧安静的电影。沉重题材靠留白、距离和光色表达，不用灾难奇观、惊悚符号或夸张表情。 |
| 排除项 | 不让模型生成标题、字标、水印、伪 UI 或乱字。非必要不画可识别品牌；不做塑料 3D、素材库摆拍、密集拼贴或假新闻照片。 |

## 可复用提示词

先写画面，再写风格。方括号每篇都替换。若正文插图不是封面，可调整画幅和景别；同篇尽量复用材质和光线逻辑，而不是让所有插图长得一样。

```text
Landscape 3:2 editorial cover for ASHFOG Playroom.
Show [one concrete visual idea from this story], viewed from [angle], at [time or light condition].
Work in tactile layered cut paper and restrained risograph or screenprint grain.
Use [dusk violet and charcoal plum, or a subject-appropriate equivalent] as a base;
let [warm tangerine or a subject-specific accent] guide the eye. Omit lime unless it helps.
One readable focal point, purposeful negative space, clear depth through a few paper layers.
[Specify the subject's emotional register and one detail that makes this image particular.]
Illustration, not a documentary photograph. No typography, watermarks, badges, or logos.
```

## 封面、正文配图和上线检查

1. **封面单独生成。** 正常文章使用为该文生成的原创 AshFog 封面。用户给了影片剧照、复原画、截图或其他配图时，它们默认放正文，不顶替封面，除非用户明确指定。封面额度暂不可用时，记录阻碍并重试，不把其他图片悄悄顶上。
2. **正文只放有用的图。** 需要展示实物、网页或影片画面时，可用获准使用的原图，标明来源或性质。原创正文插图可与封面同一视觉语言。复原图明确标「插画复原」，不要当作现场证据；重要数据、时间和标签由正文给出，不交给图像模型写。
3. **同时看大图和小图。** 检查主题是否一眼可辨、主体边缘是否适合卡片裁切、有无乱字或误导细节。示例图是风格参考，不是可重复使用的封面库。
4. **同图双语。** 同一原图输出 1536×1024 的 `cover.webp` 和 768×512 的 `cover-768.webp`，放在 `public/images/articles/<slug>/`，每个普通图片文件小于 1 MiB。中文版和英文版共用图片但各写自己的 alt，描述实际画面，不堆关键词。构建及上线验证见[根发布规范](../SKILL.md)。
