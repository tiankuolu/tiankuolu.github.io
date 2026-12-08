---
title: 从一张图到 12 秒成片：AIGC 视频怎么做
summary: 用同一只杯子的三个镜头，理解什么交给模型，什么留给剪辑。
kind: 技术
---

## 1. 先把结果定下来

让模型做「一个有电影感的咖啡宣传片」，往往能得到几秒漂亮画面，却可能在第二个镜头里换了一只杯子。这里把目标缩小：深绿粗陶杯，杯柄朝右，木桌和左侧窗光，三个约 4 秒的镜头，最后导出 16:9 的 MP4。不安排复杂手部动作，也不让模型生成片中文字。下文是可照做的方案和验收标准，不是已生成的成片。

以 [早期 Sora 技术报告](https://openai.com/index/video-generation-models-as-world-simulators/)公开的实现为例，扩散式视频模型处理的是压缩后的时空表示，既要生成画面，也要生成相邻时刻之间的变化。它不等同于搭建一个可精确控制的 3D 场景，也不只是独立生成每一帧。文生视频更适合探索整体画面；图生视频有参考图给定初始外观，可以把提示更集中在运动上。但参考图不保证物体不会变形。

## 2. 把流程变成三张分镜

第一镜（0–4 秒）：固定中景，杯子不动，蒸汽缓慢上升，交代桌面与光。第二镜（4–8 秒）：镜头朝杯口缓慢推进，让视线落到杯子，桌子不动。第三镜（8–12 秒）：从同一张参考图裁出杯口近景，固定机位，给字幕留位置。

可以用自己的照片或有权使用的图，生成前先看杯柄连接处、杯沿和桌面边缘。近景不必重新生成一只杯子。用同一张图和同一套光线起步，接镜费用通常也更容易控制；但成片仍要逐镜检查。

<figure style="margin:1.5rem 0"><svg xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:auto" viewBox="0 0 760 242" role="img" aria-label="成片时间线"><title>成片时间线</title><rect width="760" height="242" rx="20" fill="#f5f8f2"/><text x="25" y="37" font-size="24" font-weight="700" fill="#153d2e" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">成片时间线</text><rect x="25" y="58" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="86" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">01</text><text x="100" y="86" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">0–4 秒｜固定中景</text><path d="M 60 103 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="116" width="710" height="44" rx="9" fill="#edf2df"/><text x="44" y="144" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">02</text><text x="100" y="144" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">4–8 秒｜镜头推进</text><path d="M 60 161 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="174" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="202" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">03</text><text x="100" y="202" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">8–12 秒｜固定近景</text></svg></figure>

## 3. 写动作提示，剪接交给后期

以 [Runway Gen‑4.5 图生视频](https://help.runwayml.com/hc/en-us/articles/46974685288467-Creating-with-Gen-4-5) 为例，第二镜的提示可写「镜头以匀速缓慢推向杯口。杯子和桌子保持静止，薄蒸汽缓缓向上飘散，窗光保持稳定。」参考图负责杯子的外观，提示描述动作。重复强调「电影感」不如明确是哪一样东西在动。[图生视频提示官方指南](https://help.runwayml.com/hc/en-us/articles/48324313115155-Image-to-Video-Prompting-Guide)

每镜最多三版，第二版只改一个明显问题；记下模型、参考图、提示、比例、时长、修改项，有 seed 时也记下。接缝不自然，先试剪掉静止帧或切到明显不同的景别。不要用慢转场遮住变形。字幕在后期叠加，统一帧率和比例，声音选自制或有授权的素材。

## 4. 验收先看镜头，再看全片

逐镜看首、中、末帧，再按正常速度静音看一遍。先查主体一致（杯柄方向、杯沿形状）、动作吻合（是摄影机靠近，不是杯子在滑）、时间稳定（不闪烁、不抽动）。全片再查接缝、信息是否清楚、导出能不能正常播放。前三类问题回到参考图或动作提示，后几类先检查剪辑与导出。[VBench](https://arxiv.org/abs/2311.17982) 也把主体一致、运动平滑与时间闪烁分开看；这里借的是拆指标的方法，不等于完成了基准评测。

这个工作流的交付物是参考图、分镜、生成记录和通过检查的成片。某一帧漂亮，不代表三个镜头已经能组成一条视频。

<figure style="margin:1.5rem 0"><svg xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:auto" viewBox="0 0 760 300" role="img" aria-label="按故障回到对应环节"><title>按故障回到对应环节</title><rect width="760" height="300" rx="20" fill="#f5f8f2"/><text x="25" y="37" font-size="24" font-weight="700" fill="#153d2e" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">按故障回到对应环节</text><rect x="25" y="58" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="86" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">01</text><text x="100" y="86" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">杯子变形 → 参考图</text><path d="M 60 103 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="116" width="710" height="44" rx="9" fill="#edf2df"/><text x="44" y="144" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">02</text><text x="100" y="144" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">动作走样 → 动作提示</text><path d="M 60 161 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="174" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="202" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">03</text><text x="100" y="202" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">接缝不顺 → 剪辑</text><path d="M 60 219 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="232" width="710" height="44" rx="9" fill="#edf2df"/><text x="44" y="260" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">04</text><text x="100" y="260" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">成片不能播放 → 导出设置</text></svg></figure>
