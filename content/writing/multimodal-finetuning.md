---
title: 多模态大模型怎么微调？先把一张科研图读对
summary: 从图表问答出发，分清模型没看见、看错了，以及什么时候训练才有用。
kind: 技术
---

## 1. 先定义一类可以验收的读图任务

给模型一张三条曲线的仿真图，问「10 秒时哪条曲线的误差最小？」它可能找错图例，也可能读对数值却把厘米写成米。这两种错误不能揉成一个「读图准确率」。这里把任务限定为科研折线图问答：给定图片和问题，返回曲线名、读数、单位，证据不足时返回「无法判断」。不把这套方法的结论外推到视频或任意学科的图表。

先用几十张具代表性的图比较底座直答与明确格式、少量举例后的结果。如果只靠提示就能让输出符合格式，先别训练。如果放大或裁剪后模型立刻读对，瓶颈可能是输入预处理，而不是模型没学会比较。只有错误具体、重复，而且靠输入和提示难以消掉，训练才有清晰目标。

## 2. 图像是怎么进入语言模型的

以 [Qwen3-VL](https://github.com/QwenLM/Qwen3-VL) 为例，图像先由视觉编码器提取特征，再经视觉语言连接层接入语言模型。Processor 会把图片和对话模板整理成真正的模型输入；把图片路径作为普通文本发过去，不等于给模型看了图。监督微调（SFT）定义训练目标，例如让模型根据图片和问题学会输出带单位的答案。[LoRA](https://arxiv.org/abs/2106.09685) 定义怎样更新参数：冻结底座，只训练小型低秩更新。[QLoRA](https://arxiv.org/abs/2305.14314) 再把冻结的底座量化到 4 位以省显存，并不是让所有训练运算都变成 4 位。

<figure style="margin:1.5rem 0"><svg xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:auto" viewBox="0 0 760 300" role="img" aria-label="两路输入，汇入同一次训练"><title>两路输入，汇入同一次训练</title><rect width="760" height="300" rx="20" fill="#f5f8f2"/><text x="25" y="37" font-size="24" font-weight="700" fill="#153d2e" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">两路输入，汇入同一次训练</text><rect x="25" y="58" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="86" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">01</text><text x="100" y="86" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">图像 → 视觉编码器与连接层</text><path d="M 60 103 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="116" width="710" height="44" rx="9" fill="#edf2df"/><text x="44" y="144" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">02</text><text x="100" y="144" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">问题 → 文本处理</text><path d="M 60 161 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="174" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="202" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">03</text><text x="100" y="202" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">两路汇入语言模型</text><path d="M 60 219 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="232" width="710" height="44" rx="9" fill="#edf2df"/><text x="44" y="260" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">04</text><text x="100" y="260" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">预测回答 → 对照标签</text></svg></figure>

## 3. 数据和训练怎么做

用自己有权使用的仿真表格画图，再从原始数值生成标签。先做读值、比较曲线、识别单位三类题；另加图上信息不足的例子，例如询问横轴显示范围之外的点。按原始数据或图表来源分组拆分训练、验证与测试，再做改色裁剪和问句变体。否则同一条曲线只换个颜色就进了测试集，测到的是记忆。不要永远把最低的曲线画成蓝色，这会把答案意外泄露给模型。[ChartQA](https://aclanthology.org/2022.findings-acl.177/) 可用于借鉴题型。

第一版可以用 [Qwen3-VL-2B-Instruct](https://huggingface.co/Qwen/Qwen3-VL-2B-Instruct)，冻结视觉编码器和连接层，先给语言侧部分线性层加 LoRA。用 [官方训练代码](https://github.com/QwenLM/Qwen3-VL/tree/main/qwen-vl-finetune) 或 [TRL SFT](https://huggingface.co/docs/trl/en/sft_trainer) 走一条路径，记录模型和库版本。启动前抽看实际批次，确认每张图配到了正确问题、标签只监督目标回答、图像 token 没被不当截断。视觉分辨率和序列长度都会影响显存，先小批次实测；训练后再单独加载模型和 adapter，检查推理能否复现。

## 4. 评测才决定有没有微调价值

同一份测试集跑三组：底座直答、底座加提示、底座配相同提示并加载 LoRA。固定图片预处理、解码设定和评分器。分别报告曲线名准确率、数值容差通过率、单位准确率，以及应该拒答时的误答率。容差按刻度和任务精度预先设，格式解析失败单列。

再做一个反事实检查：问题保持不变，换成正确答案不同的图。如果格式变整齐了，但换图仍给旧答案，就不能说模型更会读图。本文提供可复现实验设计，不报告未运行的训练或提升。

<figure style="margin:1.5rem 0"><svg xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:auto" viewBox="0 0 760 300" role="img" aria-label="同一测试集，分开看能力"><title>同一测试集，分开看能力</title><rect width="760" height="300" rx="20" fill="#f5f8f2"/><text x="25" y="37" font-size="24" font-weight="700" fill="#153d2e" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">同一测试集，分开看能力</text><rect x="25" y="58" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="86" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">01</text><text x="100" y="86" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">底座直答</text><path d="M 60 103 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="116" width="710" height="44" rx="9" fill="#edf2df"/><text x="44" y="144" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">02</text><text x="100" y="144" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">底座 + 提示</text><path d="M 60 161 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="174" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="202" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">03</text><text x="100" y="202" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">底座 + 相同提示 + LoRA</text><path d="M 60 219 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="232" width="710" height="44" rx="9" fill="#edf2df"/><text x="44" y="260" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">04</text><text x="100" y="260" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">曲线名 / 数值 / 单位 / 拒答</text></svg></figure>
