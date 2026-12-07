---
title: Pi 源码导读：一个 Agent 如何从接到任务到持续工作
summary: 从 Pi 的包分工、Runtime 和 Agent Loop 出发，理解工具回传与上下文压缩。
kind: 技术
featured: true
---

同一个模型装进两个编程 Agent，为什么用起来不一样？有的在大仓库里越聊越慢，有的能把长任务交接下去，有的明明读了文件，最后却像没看见。要弄懂这些差异，只看模型名字不够。还得看模型外面那层程序：**它给模型看什么、允许模型做什么、怎么把每步结果带到下一轮。** Pi 把这些工作拆得比较清楚，适合拿来读源码。

## 1. Pi 是什么，为什么值得用？

Pi 是一个**开源、可扩展的 Agent Harness**。对使用者，它是终端里的编程 Agent，能读文件、改代码、跑命令。对开发者，它是一套可嵌入的组件，可以通过 TypeScript SDK 在自己的程序里运行 Agent。对想学 Agent 工程的人，它还是一个看得见实现的样本：同一个仓库里，就能追到模型调用、工具执行、会话和上下文管理。[官方仓库](https://github.com/earendil-works/pi) · [SDK 文档](https://docs.pi.dev/latest/sdk)

Pi 的取舍是：**把模型、循环、会话和终端界面分开，再给你一套能直接跑的默认组合。** 如果你只想在终端用，可以直接用成品；如果你想让自己的科研助手增加一个「读取仿真结果」工具，可以注册专用工具；如果你只想研究工具结果如何回到模型，可以直接读循环，不必先搞懂终端渲染。

这份可改造性也意味着你要自己管边界。给模型配置工具，和在操作系统层面限制进程，不是同一件事。Pi 的工具和扩展会以其进程权限运行，需要隔离时应另外使用容器或沙箱。[Pi 安全说明](https://docs.pi.dev/latest/security)

## 2. 架构：三层主线，加一个独立界面库

Pi 仓库还有其他包。理解一次本地 Agent 请求，先抓住四个：

<figure style="margin:1.5rem 0"><svg style="display:block;width:100%;height:auto" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 478" role="img" aria-label="Pi 的主线和终端界面"><rect width="760" height="478" rx="24" fill="#f6f8f3"/><title>Pi 的主线和终端界面</title><desc>终端界面是产品层使用的组件，不是模型调用的必经一层。</desc><text x="30" y="43" fill="#183628" font-size="27" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">Pi 的主线和终端界面</text><text x="30" y="72" fill="#355f4c" font-size="16" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">终端界面是产品层使用的组件，不是模型调用的必经一层。</text><rect x="30" y="98" width="700" height="67" rx="12" fill="#e9f0e6" stroke="#d0dfd0"/><text x="45" y="124" fill="#2e654b" font-size="14" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">产品层</text><text x="175" y="125" fill="#17372b" font-size="20" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">pi-coding-agent</text><text x="175" y="149" fill="#38594b" font-size="16" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">CLI / SDK：装配设定、会话、模型和工具</text><path d="M 368 167 v 12 m -4 -4 l 4 4 l 4 -4" stroke="#437e5f" stroke-width="1.5" fill="none"/><rect x="30" y="183" width="700" height="67" rx="12" fill="#e7efe1" stroke="#d0dfd0"/><text x="45" y="209" fill="#2e654b" font-size="14" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">引擎</text><text x="175" y="210" fill="#17372b" font-size="20" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">pi-agent-core</text><text x="175" y="234" fill="#38594b" font-size="16" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">Agent 循环：调模型、执行工具、处理结果</text><path d="M 368 252 v 12 m -4 -4 l 4 4 l 4 -4" stroke="#437e5f" stroke-width="1.5" fill="none"/><rect x="30" y="268" width="700" height="67" rx="12" fill="#edf1dc" stroke="#d0dfd0"/><text x="45" y="294" fill="#2e654b" font-size="14" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">模型接口</text><text x="175" y="295" fill="#17372b" font-size="20" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">pi-ai</text><text x="175" y="319" fill="#38594b" font-size="16" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">模型适配：统一请求和流式响应</text><rect x="30" y="353" width="700" height="67" rx="12" fill="#e9f0e6" stroke="#d0dfd0"/><text x="45" y="379" fill="#2e654b" font-size="14" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">产品层另用</text><text x="175" y="380" fill="#17372b" font-size="20" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">pi-tui</text><text x="175" y="404" fill="#38594b" font-size="16" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">独立的终端界面组件，不参与工具执行</text></svg></figure>

*终端界面是产品层使用的组件，不是模型调用的必经一层。*

| 包 | 具体负责什么 |
| --- | --- |
| `pi-coding-agent` | 产品和 SDK 入口。装配模型、项目资源、工具、会话与扩展，提供 CLI 和 `createAgentSession()`。 |
| `pi-agent-core` | 通用 Agent 引擎。维护运行状态，推进循环，调度工具，并发出运行事件。 |
| `pi-ai` | 模型接口。把不同提供方的消息、工具定义、流式响应等转换成上层可使用的接口。 |
| `pi-tui` | 终端界面组件。负责显示与交互，不参与模型决策和工具调度。 |

这里「三层」指产品层、引擎、模型接口。**终端界面是产品层使用的另一套组件，不是模型调用必须经过的第四层。** SDK 可以不打开终端界面，也可以走同一套会话与 Agent 循环。产品层还会直接用到模型接口中的能力，所以主线图不是完整的依赖列表。[仓库包索引](https://github.com/earendil-works/pi#packages) · [v1.0.0 SDK 入口](https://github.com/earendil-works/pi/blob/v1.0.0/packages/coding-agent/src/core/sdk.ts)

## 3. Runtime：把这一次对话接到正确的环境

假设你在一个项目目录里让 Pi 「读 report.txt，找第一个失败项」。同一句话换个目录，读的可能是另一份报告；换个会话，模型看到的前情也不同。**Runtime 负责把这些运行条件装配好，Loop 才知道拿什么跑。**

在 v1.0.0 的 SDK 里，`createAgentSession()` 是一个合适的起点。它确定工作目录，加载默认或传入的组件，恢复会话上下文，选模型和工具，再构造底层 Agent 和外层 `AgentSession`。把其中几个名字对上就够了：

<figure style="margin:1.5rem 0"><svg style="display:block;width:100%;height:auto" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 393" role="img" aria-label="Runtime 组装会话"><rect width="760" height="393" rx="24" fill="#f6f8f3"/><title>Runtime 组装会话</title><desc>createAgentSession() 将运行条件接到底层 Agent。</desc><text x="30" y="43" fill="#183628" font-size="27" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">Runtime 组装会话</text><text x="30" y="72" fill="#355f4c" font-size="16" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">createAgentSession() 将运行条件接到底层 Agent。</text><rect x="30" y="98" width="700" height="67" rx="12" fill="#e9f0e6" stroke="#d0dfd0"/><text x="45" y="124" fill="#2e654b" font-size="14" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">运行条件</text><text x="175" y="125" fill="#17372b" font-size="20" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">模型与设置</text><text x="175" y="149" fill="#38594b" font-size="16" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">选择提供方、认证与运行配置</text><path d="M 368 167 v 12 m -4 -4 l 4 4 l 4 -4" stroke="#437e5f" stroke-width="1.5" fill="none"/><rect x="30" y="183" width="700" height="67" rx="12" fill="#e7efe1" stroke="#d0dfd0"/><text x="45" y="209" fill="#2e654b" font-size="14" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">输入材料</text><text x="175" y="210" fill="#17372b" font-size="20" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">项目资源与会话</text><text x="175" y="234" fill="#38594b" font-size="16" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">加载项目规则、技能、扩展与当前分支历史</text><path d="M 368 252 v 12 m -4 -4 l 4 4 l 4 -4" stroke="#437e5f" stroke-width="1.5" fill="none"/><rect x="30" y="268" width="700" height="67" rx="12" fill="#edf1dc" stroke="#d0dfd0"/><text x="45" y="294" fill="#2e654b" font-size="14" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">对外入口</text><text x="175" y="295" fill="#17372b" font-size="20" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">AgentSession + Agent</text><text x="175" y="319" fill="#38594b" font-size="16" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">运行任务并发出可订阅的事件</text></svg></figure>

*createAgentSession() 将运行条件接到底层 Agent。*

| 组件 | 它决定什么 |
| --- | --- |
| `ModelRuntime` | 模型配置、提供方和认证如何接起来，模型请求走哪条路。 |
| `SettingsManager` | 项目与全局配置如何生效，例如上下文压缩设置。 |
| `ResourceLoader` | 从哪里发现项目指令、Skills 和扩展等资源。 |
| `SessionManager` | 会话怎么保存、怎么找到当前分支，以及怎么重建分支上的历史。 |
| `AgentSession` | 把这些组件和底层 Agent 接起来，对外提供提交消息、订阅事件等操作。 |

这里的 Runtime 是对**本地会话的运行设施**的统称，不是一个叫 Runtime 的万能类，也不是 Pi Durable。源码里的 `ModelRuntime` 只负责其中和模型有关的部分。用 SDK 时，`session.prompt(...)` 提交任务，`session.subscribe(...)` 订阅运行中的事件。前者让它开始工作，后者让调用侧观察工作过程。[v1.0.0 SDK 装配](https://github.com/earendil-works/pi/blob/v1.0.0/packages/coding-agent/src/core/sdk.ts) · [AgentSession 源码](https://github.com/earendil-works/pi/blob/v1.0.0/packages/coding-agent/src/core/agent-session.ts)

## 4. 一个 Agent Loop：一次任务，两次模型请求

还是看刚才那份报告。示例输入是「读 report.txt，告诉我第一个失败项」。假定模型选了 Pi 的 `read` 工具，一次正常的往返可以拆成下面几步：

<figure style="margin:1.5rem 0"><svg style="display:block;width:100%;height:auto" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 393" role="img" aria-label="读取报告的两次模型请求"><rect width="760" height="393" rx="24" fill="#f6f8f3"/><title>读取报告的两次模型请求</title><desc>工具执行和模型看到结果，是两个不同的时刻。</desc><text x="30" y="43" fill="#183628" font-size="27" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">读取报告的两次模型请求</text><text x="30" y="72" fill="#355f4c" font-size="16" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">工具执行和模型看到结果，是两个不同的时刻。</text><rect x="30" y="98" width="700" height="67" rx="12" fill="#e9f0e6" stroke="#d0dfd0"/><text x="45" y="124" fill="#2e654b" font-size="14" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">第 1 次请求</text><text x="175" y="125" fill="#17372b" font-size="20" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">Pi 提供任务与工具</text><text x="175" y="149" fill="#38594b" font-size="16" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">模型根据任务请求 read(report.txt)</text><path d="M 368 167 v 12 m -4 -4 l 4 4 l 4 -4" stroke="#437e5f" stroke-width="1.5" fill="none"/><rect x="30" y="183" width="700" height="67" rx="12" fill="#e7efe1" stroke="#d0dfd0"/><text x="45" y="209" fill="#2e654b" font-size="14" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">本地动作</text><text x="175" y="210" fill="#17372b" font-size="20" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">Pi 执行读取</text><text x="175" y="234" fill="#38594b" font-size="16" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">工具结果按调用关联返回</text><path d="M 368 252 v 12 m -4 -4 l 4 4 l 4 -4" stroke="#437e5f" stroke-width="1.5" fill="none"/><rect x="30" y="268" width="700" height="67" rx="12" fill="#edf1dc" stroke="#d0dfd0"/><text x="45" y="294" fill="#2e654b" font-size="14" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">第 2 次请求</text><text x="175" y="295" fill="#17372b" font-size="20" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">结果进入模型上下文</text><text x="175" y="319" fill="#38594b" font-size="16" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">模型依据报告给出首个失败项</text></svg></figure>

*工具执行和模型看到结果，是两个不同的时刻。*

第一次请求里的重点是**用户任务和可用工具**。模型还没读到文件，只能给出结构化请求，类似「工具用 read，路径是 report.txt」。接下来是真正的 I/O：Pi 找到工具、核对参数、执行读取，把结果作为与该请求关联的工具消息加入上下文。第二次调用模型时，报告内容才成为模型能依据的信息。比如报告先写 `PASS test_empty`，后写 `FAIL test_total`，模型这时才有依据回答 `test_total`。

源码可以直接读 [v1.0.0 的 agent-loop.ts](https://github.com/earendil-works/pi/blob/v1.0.0/packages/agent/src/agent-loop.ts)。在正常路径上，`runLoop` 收到本轮模型响应后找到其中的工具调用，`executeToolCalls` 执行工具，然后把工具结果追加到 `currentContext.messages`。如果还有需要处理的工具结果或待处理消息，循环继续；没有后续工作时才结束。真实实现还处理取消、错误、队列和扩展钩子。这里的两次请求只是一次读文件的例子，不是所有任务都固定两轮。

## 5. 上下文压缩：历史没删，下一轮看的内容变了

Agent 连续工作时，每次读文件或跑测试都可能留下输出。模型的上下文窗口是单次请求能容纳的内容，不等于 Pi 在磁盘上保存的完整会话。**压缩针对下一轮要送给模型的内容，不等于删掉原来的记录。**

先把三个范围分开：

- **会话记录**：保存消息、模型切换、压缩等事件。已有分支时，当前分支由历史路径决定，不是把整个文件里所有分支拼起来。
- **当前分支**：这次续聊沿着哪条路径往前走。
- **模型上下文**：Pi 根据当前分支组装出的请求材料。压缩后，旧消息可以仍在记录里，但改用摘要代表它们。

Pi 的自动压缩可以用两个参数理解。**`reserveTokens`** 设定剩余空间少到什么程度时触发；**`keepRecentTokens`** 决定大致保留多少近处原文。v1.0.0 源码中的默认值分别是 16,384 和 20,000。比如模型窗口是 100,000 token，开启自动压缩后，估算上下文长度**超过 83,616** 时满足这一阈值条件。20,000 是选切点时的近似保留预算，不是摘要长度，也不是固定要删掉的量。[v1.0.0 压缩实现](https://github.com/earendil-works/pi/blob/v1.0.0/packages/coding-agent/src/core/compaction/compaction.ts)

<figure style="margin:1.5rem 0"><svg style="display:block;width:100%;height:auto" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 308" role="img" aria-label="完整会话与模型输入"><rect width="760" height="308" rx="24" fill="#f6f8f3"/><title>完整会话与模型输入</title><desc>旧会话条目仍在，缩短的是下一次发给模型的上下文。</desc><text x="30" y="43" fill="#183628" font-size="27" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">完整会话与模型输入</text><text x="30" y="72" fill="#355f4c" font-size="16" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">旧会话条目仍在，缩短的是下一次发给模型的上下文。</text><rect x="30" y="98" width="700" height="67" rx="12" fill="#e9f0e6" stroke="#d0dfd0"/><text x="45" y="124" fill="#2e654b" font-size="14" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">会话存储</text><text x="175" y="125" fill="#17372b" font-size="20" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">旧原文 + 近期原文 + 压缩条目</text><text x="175" y="149" fill="#38594b" font-size="16" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">追加摘要和 firstKeptEntryId，原历史不删</text><path d="M 368 167 v 12 m -4 -4 l 4 4 l 4 -4" stroke="#437e5f" stroke-width="1.5" fill="none"/><rect x="30" y="183" width="700" height="67" rx="12" fill="#e7efe1" stroke="#d0dfd0"/><text x="45" y="209" fill="#2e654b" font-size="14" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">下一轮输入</text><text x="175" y="210" fill="#17372b" font-size="20" font-weight="700" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">系统提示等 + 摘要 + 近期原文</text><text x="175" y="234" fill="#38594b" font-size="16" font-family="Microsoft YaHei,Noto Sans CJK SC,sans-serif">用摘要代替旧段，从 firstKeptEntryId 起保留原文</text></svg></figure>

*旧会话条目仍在，缩短的是下一次发给模型的上下文。*

实际处理时，Pi 从当前历史末尾向前估算，找一个可用切点；把较早的一段交给模型写成结构化摘要；再追加一条 `CompactionEntry`，记下摘要和原文从哪里开始保留，即 `firstKeptEntryId`。下一次组装上下文，用**摘要 + 从这个位置起的近期原文**，而不是重新把旧段原文发送一遍。原先的会话条目不会因此被删除。除了自动触发，也可以手动用 `/compact`。[压缩文档](https://docs.pi.dev/latest/compaction) · [v1.0.0 会话重建](https://github.com/earendil-works/pi/blob/v1.0.0/packages/coding-agent/src/core/session-manager.ts)

摘要是有损的。它能告诉模型「已排除解析器的问题」，却可能没保留一个低频但关键的报错原文。所以值得长期保留的约束、数据结论或排查证据，应该有独立文件可查，不必赌一份摘要记全。上下文压缩解决的是**同一项工作怎样在有限窗口里继续**，不是自动获得可靠的长期记忆。

## 小结

Pi 可以看成三段连续的工作：**Runtime 装配**这一轮的模型、工具和会话；**Agent Loop**把模型决定、工具执行和结果回传接成闭环；**上下文压缩**在任务拉长时重新组织下一轮模型要看的历史。终端把这些过程显示给你，SDK 则让你把它们接进自己的程序。这就是 Pi 既是一个可以直接使用的编程 Agent，也是一套可以阅读和复用的工程实现的原因。

*写作参考：[费曼学徒冬瓜的 Pi 双轨教程](https://dgzhuya.com/)。实现、命名与数值以文中链接的 Pi v1.0.0 源码为准；官方在线文档链接用于延伸阅读。*
