---
title: Poteto 的 pstack：让 Coding Agent 拿证据再说完成
summary: 用轨道结果的 CSV 导出，看通用工程流程怎样接上项目自己的验证。
kind: 技术
---

## 1. 从「测试通过」与「文件能用」的差别讲起

给轨道结果加 CSV 导出，Agent 说测试全过。真正打开文件才发现，备注含逗号时后面的列错位，遇到换行又像多出一条记录。这个例子说明，程序能写出文件和别人能正确使用文件，不是一个验收标准。

[Poteto（Lauren Tan）](https://github.com/poteto) 把这类工程流程做成了 [pstack](https://github.com/cursor/plugins/tree/main/pstack)。它在编程 Agent 之上组织做事步骤，不接管底层模型，也不替代项目自己的测试。本次查阅的[插件清单](https://github.com/cursor/plugins/blob/main/pstack/.cursor-plugin/plugin.json)标注 MIT、0.15.51。它在 Cursor 的多插件仓库里，不能拿整个仓库的 Star 当 pstack 自身的采用量。[README](https://github.com/cursor/plugins/blob/main/pstack/README.md) 给出了 Cursor 和 Claude Code 的入口，但宿主特有的能力并不完全等价。

## 2. 入口、Playbook、Skill 和 Principle

/poteto-mode 读需求，再选 Playbook。新增导出倾向 Feature；修已有导出的错列问题更接近 Bug Fix。这个分流是 Agent 按指南作判断，不是每次都确定的分类器。Playbook 组织先后，Skill 解决局部动作，Principle 表达贯穿任务的约束，例如交付前拿到能复核的产物。[入口说明](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/SKILL.md)

这里最值得注意的是**项目自己的 Verification Skill**：通用包能提醒 Agent「证明改动对了」，但不知道项目从哪个入口跑、用了哪条危险边界样本、应该读什么输出。[官方验证指南](https://github.com/cursor/plugins/blob/main/pstack/docs/guide/06-verify-and-ship.md)和[作者示例仓库](https://github.com/poteto/verification-skill-example)展示了如何把启动、操作、证据与清理写进项目。

<figure style="margin:1.5rem 0"><svg xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:auto" viewBox="0 0 760 300" role="img" aria-label="pstack 的工程流程"><title>pstack 的工程流程</title><rect width="760" height="300" rx="20" fill="#f5f8f2"/><text x="25" y="37" font-size="24" font-weight="700" fill="#153d2e" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">pstack 的工程流程</text><rect x="25" y="58" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="86" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">01</text><text x="100" y="86" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">目标 → poteto-mode</text><path d="M 60 103 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="116" width="710" height="44" rx="9" fill="#edf2df"/><text x="44" y="144" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">02</text><text x="100" y="144" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">Playbook 排顺序</text><path d="M 60 161 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="174" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="202" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">03</text><text x="100" y="202" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">Skills 做动作，原则定约束</text><path d="M 60 219 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="232" width="710" height="44" rx="9" fill="#edf2df"/><text x="44" y="260" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">04</text><text x="100" y="260" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">项目验证 → 出示证据</text></svg></figure>

## 3. 怎样证明导出功能能用

这是基于文档设计的示例，不是实测。把改动限定在导出层，保留原默认输出。字段按 case_id、delta_v_m_s、tof_days、notes 排列，明确速度和时间单位；备注允许中文、逗号、引号和换行。用固定样本做两层验证。

第一层单独调用写出函数，再用标准 CSV 解析器读回；对比表头、字段值和记录数。第二层走真实命令，生成实际文件，再用同一组断言检查，顺手回归旧输出。不能用物理行数判断记录数，因为字段合法包含换行。交付时写清实际跑了什么、证据在哪、还有哪条没验证。只跑了写出函数就只声称单元检查通过。

<figure style="margin:1.5rem 0"><svg xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:auto" viewBox="0 0 760 242" role="img" aria-label="两层证据，不互相替代"><title>两层证据，不互相替代</title><rect width="760" height="242" rx="20" fill="#f5f8f2"/><text x="25" y="37" font-size="24" font-weight="700" fill="#153d2e" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">两层证据，不互相替代</text><rect x="25" y="58" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="86" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">01</text><text x="100" y="86" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">单元级：写出函数 → 解析器</text><path d="M 60 103 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="116" width="710" height="44" rx="9" fill="#edf2df"/><text x="44" y="144" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">02</text><text x="100" y="144" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">端到端：真实命令 → 文件 → 解析器</text><path d="M 60 161 v 11 m -3 -3 l 3 3 l 3 -3" stroke="#4c8068" stroke-width="1.5" fill="none"/><rect x="25" y="174" width="710" height="44" rx="9" fill="#e5efe4"/><text x="44" y="202" font-size="17" font-weight="700" fill="#357055" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">03</text><text x="100" y="202" font-size="20" fill="#142e25" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">共同断言：表头、字段、记录数</text></svg></figure>

## 4. 我会先借验证，不急着装满

对很小的改动，上完整流程会增加协调负担。对多个入口、产物必须交给别人用的功能，本地验证说明很划算。Matt 的包更适合拿来澄清要做哪件事和怎么切小；pstack 在这个例子里的亮点是怎样证明真实入口能用。两篇采用同一份报告场景，但没有实际跑两套包做性能对照。试用第三方插件时先阅读版本和权限，默认在没有生产凭据、没有自动发布权限的环境中验证。
