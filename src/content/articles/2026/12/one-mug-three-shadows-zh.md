---
title: "一只杯子，三个影子"
description: "杯子留在原地，灯借你挪一挪。描下三道影子，猜猜哪两道一样长。等灯走出画面，再从一把椅子和一架纸飞机找回它。"
publishedAt: 2026-12-18T01:00:00Z
updatedAt: 2026-12-20T04:25:00Z
category: ideas
tags:
  - everyday
  - light
  - small-experiments
featured: true
coverFocusX: 6
language: zh-CN
translationOf: one-mug-three-shadows
heroImageUrl: "/images/articles/one-mug-three-shadows/cover.webp"
heroImageAlt: "台灯照着一只浅色杯子，紫色的长影子一直伸出橙红色桌面右下角"
interactions:
  - type: shadow
    id: desk
    title: "给杯子描三次边"
    angle: 300
    elevation: 28
  - type: quiz
    id: guess
    title: "如果只剩下一道很长的影子，你能肯定杯子很高吗？"
    options:
      - label: "能，影子是杯子躺下来的样子"
        feedback: "把灯调到最低，再把它举高。同一只杯子能在纸上躺出好几种身高。"
        correct: false
      - label: "还得知道光是斜着照，还是从高处照"
        feedback: "矮杯遇上低低的光，也能拖出一条长尾巴。想比较两只杯子的高矮，先让它们站在同一片平行光里。"
        correct: true
  - type: hotspots
    id: room
    title: "灯在画框外的哪一边？"
    image:
      src: "/images/articles/one-mug-three-shadows/afterlight.webp"
      alt: "橘色地板上，木椅的长影子向右下伸展，旁边一架青柠色纸飞机只投下一小块阴影。"
    points:
      - x: 23
        y: 66
        title: "从椅脚出发"
        text: "跟着椅脚下那条细线往右下走，走的是影子的方向。掉个头，顺着它往左上方找，光从那边来。"
      - x: 69
        y: 83
        title: "地板上也有一把椅背"
        text: "看紫色里露出来的橘色长条。椅背的空当让光穿了过去，连缝隙也被画在了地上。"
      - x: 79
        y: 51
        title: "飞机还没起飞"
        text: "纸飞机的机翼只离地一点点，影子还贴着它。试着把纸飞机捏起来，哪一刻，影子会和机翼分家？"
sources:
  - title: "史密森天体物理天文台《影子》"
    url: "https://hte.si.edu/shadowsmore.html"
  - title: "旧金山探索馆《探索光与影》"
    url: "https://www.exploratorium.edu/tinkering/projects/light-shadow-explorations"
---

纸要是只有一张，杯子可别放正中间。

把它往左挪一挪，再挪一点。等你把灯放低，就知道为什么要给右边留那么大的空。

## 先别碰杯子

下面这盏灯借给你。按一下「描下影子」，再把灯**举高**，描第二次。最后，手别往下落，带着灯**绕到旁边**，描第三次。

::play[desk]

现在随便把灯拖开。留在桌面上的三条虚线里，哪两条一样长？

第二条和第三条。它们一个朝这边，一个朝那边，像钟面上同一根分针走了二十来分钟。要是你自己挪过灯，按「重来」，用上面三个位置再试一遍。

这里有个小小的视觉圈套。你斜着看桌面，朝远处伸的线会显得短。读数算的是桌面上的实际距离，从杯底中心量到杯口中心投影的位置。为了方便比较，虚线只描杯身，没算杯把。

## 从杯沿搭一道滑梯

想象有一束光刚好擦过杯沿。顺着它往下滑，滑到纸面就停。滑梯越陡，落脚处离杯子越近。把它放平些，你就得多往前滑一段。

屏幕里，光线像一排平行的滑梯。试着把仰角调到 **45°**，这时横着走的距离和竖着落的高度正好相等。影长读数是杯高的 **1.00 倍**。

::play[guess]

[史密森天体物理天文台的影子指南](https://hte.si.edu/shadowsmore.html)提到，从影子的形状和长度，能倒推光源和物体的位置关系。现在把屏幕上的灯关在这一页里，换一盏真的。

## 给白纸留一条尾巴

一只不透光的空杯子，一支铅笔，手机手电筒。把旁边的灯关掉一盏，手电筒从左边照，举得比杯口略高。在影子最远的地方点一下铅笔。影子跑出了纸边，就给它续上一截旧信封。

这回让手电筒直直往上走，再点一下。最后绕到另一边。手机的光会向外散，离杯子又近，纸上的记号和刚才的数字对不上也很正常。倒是可以把手停下来，只转一转杯子，直到杯把的影子里漏出一粒光。

[旧金山探索馆的光影活动](https://www.exploratorium.edu/tinkering/projects/light-shadow-explorations)还有个玩法，离开桌子，去别处找影子。试试下面这间屋子。画里没画灯。

::play[room]

收桌子的时候，杯子和灯都可以拿走。那张纸先别扔。

明天换个人来猜。纸上这三个铅笔点，哪一个差点跑出去？
