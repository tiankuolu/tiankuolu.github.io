---
title: Matt Pocock 的工程 Skills：从模糊需求到可验收的任务
summary: 拿同一个 CSV 功能看清楚，在哪一步让 Agent 写代码才合适。
kind: 技术
---

## 1. 工具包在管什么

让 Agent 给测试报告命令加个「只显示失败项」的开关。它很快写完代码，但把 ERROR 也滤进来了、改了原来顺序、没匹配项时还退出失败。代码能跑，需求却一直没说清楚。[Matt Pocock 的工程 Skills](https://github.com/mattpocock/skills) 试图把容易被跳过的动作拆成独立步骤：澄清、写规格、拆票、实现和审查。它是一套给 Coding Agent 读的工程说明，不是模型或运行框架；能否改文件、跑测试和创建工单，取决于宿主工具和授权。

Matt 是 Total TypeScript 的作者。仓库在本次资料查阅时显示约 34 万 Stars，说明受关注，不等于用户数或效果数据。下文按[固定提交中的工程目录](https://github.com/mattpocock/skills/tree/7739eaed7f8f3915437a8def198a6d0d7206dbc7/skills/engineering)来讲；使用前对照现在的 README，不把旧版命令当现行要求。

## 2. 每一步要留下什么

先用 /grill-with-docs 澄清模糊术语，借已有代码和文档查能查清的事；涉及取舍由人决定。需要时 /to-spec 整理规格。/to-tickets 把规格拆成能端到端验收的工单，而不是按前端和后端生硬分层。/implement 用测试带着实现走；code-review 把是否符合项目规范、是否满足规格分开审查。可以先约定本地 tracker，不必在试验时向外部系统发工单。[作者的技能路线图](https://www.aihero.dev/skills)

这些命令不必每次全部使用。行为和边界已经明确时，跳过对齐；只有一处小改动时，不必写长规格和三张票。这个包最有用的不是多出一套仪式，而是让关键决定留给后续的人和 Agent 复查。

<figure style="margin:1.5rem 0"><svg xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:auto" viewBox="0 0 760 300" role="img" aria-label="从决定到可复查的产物"><title>从决定到可复查的产物</title><rect width="760" height="300" rx="20" fill="#f5f8f2"/><text x="25" y="37" font-size="24" font-weight="700" fill="#153d2e" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">从决定到可复查的产物</text><rect x="25" y="58" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="86" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">01</text><text x="100" y="86" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">澄清规则 → 术语和决定</text><path d="M 60 103 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="116" width="710" height="44" rx="9" fill="#edf2df"/><text x="44" y="144" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">02</text><text x="100" y="144" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">整理范围 → 规格</text><path d="M 60 161 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="174" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="202" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">03</text><text x="100" y="202" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">切小工作 → 可验收工单</text><path d="M 60 219 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="232" width="710" height="44" rx="9" fill="#edf2df"/><text x="44" y="260" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">04</text><text x="100" y="260" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">实现与审查 → 测试和改动</text></svg></figure>

## 3. 用一个开关把工程流程走实

下面是按源码设计的演示，不是已运行的对比。现有命令把 CSV 转成 Markdown，想加 --failed-only。先约定：去掉首尾空格再转大写，仅匹配 FAIL；保留输入顺序；无匹配项依然输出表头；不传开关时行为不变。把这些写进一张能验收用户入口的票，不拆成「加参数」与「写过滤函数」两张孤立工单。

给三条状态 PASS、空格包住的小写 fail、ERROR；开启开关应只剩第二条，关闭应保留三条。另用一份只有 PASS 的样本验空结果。先确认新测试能在旧行为上失败，再看实现能不能让它通过。规范审查关注参数命名和输出风格；规格审查看归一化、保序、空结果与默认行为。即使代码很漂亮，也可能没做好后一组。

<figure style="margin:1.5rem 0"><svg xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:auto" viewBox="0 0 760 242" role="img" aria-label="两条审查线"><title>两条审查线</title><rect width="760" height="242" rx="20" fill="#f5f8f2"/><text x="25" y="37" font-size="24" font-weight="700" fill="#153d2e" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">两条审查线</text><rect x="25" y="58" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="86" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">01</text><text x="100" y="86" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">规范：参数命名、风格</text><path d="M 60 103 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="116" width="710" height="44" rx="9" fill="#edf2df"/><text x="44" y="144" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">02</text><text x="100" y="144" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">规格：归一化、保序、空结果</text><path d="M 60 161 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="174" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="202" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">03</text><text x="100" y="202" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">汇合：代码与可运行的证据</text></svg></figure>

## 4. 适合什么，不适合什么

复杂需求、边界模糊、前后要分几轮做时最适合。小修若原本几分钟就能判断，额外访谈可能比改动还贵。想比较效果，可固定模型、代码快照和任务，在同一套隐藏测试下比较直接实现与使用 Skill 的版本，再看澄清和返工次数。一道题够教学，不够给整套工具下统计结论。
