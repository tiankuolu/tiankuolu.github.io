---
title: RSI 入门：Agent 改好了答案，还是改好了自己？
summary: 区分答案迭代、系统改进与模型训练，再用独立评测检验提升。本文 RSI 指 Recursive Self-Improvement。
kind: 技术
---

## 1. 三种改进留下的东西不同

Agent 把一份总结重写三遍，最后一版更清楚，这次输出变好了。如果它发现自己老把发布日期当截止日，修改了一条持久规则，让下一次新通知也受益，变好的是今后做事的方法。只反复跑同一套流程叫迭代；如果负责提出、筛选或管理改进的机制本身也被改了，并接手下一代改进，才体现这里说的递归。术语在不同论文里的范围不完全一致，最好直接说明哪部分改了、改动存在哪、下一轮谁来接手。[Sakana AI 的 RSI 研究方向](https://sakana.ai/rsi-lab/)

## 2. 从论文案例看改动边界

[Self-Refine](https://proceedings.neurips.cc/paper_files/paper/2023/hash/91edff07232fb1b55a505a9e9f6c0ff3-Abstract-Conference.html)让模型生成、反馈并修订当前答案，不需要额外训练。[STOP](https://proceedings.colm.cc/paper_files/paper/2024/hash/52eb24c316c78cc144dfa54f1f4bb4ec-Abstract-Conference.html)研究一个使用 LLM 的优化程序能否改进自身，底层 LLM 权重不变。[STaR](https://proceedings.neurips.cc/paper_files/paper/2022/hash/639a9a172c044fbb64175b5fad42e9a5-Abstract-Conference.html)则循环生成推理示例，筛选后再微调模型，变化留在检查点里。

[Sakana AI 的 Darwin Gödel Machine](https://sakana.ai/dgm/)把多个候选版本保存在档案中，不总从当前最高分版本出发。这样早期分数不高的分支，后面仍有机会与新的改动组成更好的候选。论文结果是在指定评测中取得的，不说明系统会无上限升级，也不保证转到另一类任务同样有效。

<figure style="margin:1.5rem 0"><svg xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:auto" viewBox="0 0 760 242" role="img" aria-label="三种改动对象"><title>三种改动对象</title><rect width="760" height="242" rx="20" fill="#f5f8f2"/><text x="25" y="37" font-size="24" font-weight="700" fill="#153d2e" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">三种改动对象</text><rect x="25" y="58" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="86" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">01</text><text x="100" y="86" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">当前答案 → 本次产物</text><path d="M 60 103 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="116" width="710" height="44" rx="9" fill="#edf2df"/><text x="44" y="144" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">02</text><text x="100" y="144" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">提示词 / Harness → 后续任务</text><path d="M 60 161 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="174" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="202" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">03</text><text x="100" y="202" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">模型权重 → 新检查点</text></svg></figure>

## 3. 先用一个受限实验理解反馈闭环

用合成活动通知提取报名截止时间：没有明确日期就返回 null，旧截止日被延长时用更新后的日期。固定模型、程序、评分器和数据，只允许候选生成器改一段提示词，不执行候选代码，不连接生产或自动部署。比较固定提示、人手改写、模型提议候选三组。开发集找错误，验证集筛选候选，最多三轮，每轮四个候选；定稿后才用独立测试集。

把同一措辞模板按家族分组再拆数据，防止「换个日期就进测试集」等泄漏。除格式和精确匹配外，单列无截止日期通知的误填率。这个简单例子让改进被下一轮继承，但没有改变优化器或模型权重，所以只把它称为受限提示词优化，不将其说成完整 RSI。

<figure style="margin:1.5rem 0"><svg xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:auto" viewBox="0 0 760 300" role="img" aria-label="独立终测是单向闸门"><title>独立终测是单向闸门</title><rect width="760" height="300" rx="20" fill="#f5f8f2"/><text x="25" y="37" font-size="24" font-weight="700" fill="#153d2e" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">独立终测是单向闸门</text><rect x="25" y="58" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="86" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">01</text><text x="100" y="86" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">基线 → 开发集找错</text><path d="M 60 103 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="116" width="710" height="44" rx="9" fill="#edf2df"/><text x="44" y="144" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">02</text><text x="100" y="144" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">候选 → 验证集筛选（最多三轮）</text><path d="M 60 161 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="174" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="202" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">03</text><text x="100" y="202" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">独立终测 → 回归对照</text><path d="M 60 219 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="232" width="710" height="44" rx="9" fill="#edf2df"/><text x="44" y="260" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">04</text><text x="100" y="260" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">人工选择，不自动部署</text></svg></figure>

## 4. 提升的证据长什么样

验证集涨分而独立测试不涨，最多说明过程适应了开发题型。独立测试涨了但误填更多，也不能直接接受。应保留旧版本、错误样本和对比条件，分开报告能力提升和旧能力回归；候选进入报告，由人决定是否采用。[Anthropic Agent 评测指南](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)有对这两类评测的区分。

本文没有运行上述实验。真正要学习的，是把版本变化和评测变化同时记录下来：改了哪里、下一轮是否继承、变化有没有跨到新题。
