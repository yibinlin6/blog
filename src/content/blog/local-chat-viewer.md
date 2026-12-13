---
title: '微信 4.x & QQNT 本地聊天记录查看器'
description: '基于 yeliqin666 分享的微信 4.x 本地查看器，用反重力扩展了 QQNT 9.9.x 支持。介绍工具的构成与输入输出、为什么推荐通过本地 API 或导出 TXT/CSV 喂给 AI，以及日常用法、修掉的两个小 Bug 和隐私说明。'
pubDate: '2026-12-13'
category: 'tech'
heroImage: '../../assets/local-chat-viewer/cover-pipeline.jpg'
---

这个便携小工具最早的微信 4.x 底座，由 [yeliqin666](https://github.com/yeliqin666) 分享。我让反重力顺手加上了 QQNT 9.9.x 的数据读取与解析能力，并把微信和 QQ 统一放进了同一个本机 Web 页面和接口里——整个扩展过程非常丝滑，没遇到半点卡顿。

<div style="background: var(--wash); border: 1px solid var(--line); border-radius: 14px; padding: 1.15rem 1.35rem; margin: 1.5rem 0; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem;">
  <div style="min-width: 220px;">
    <p style="margin: 0; font-weight: 600; color: var(--ink); line-height: 1.4;">yibinlin6 / Chat-history-reader</p>
    <p style="margin: 0.25rem 0 0 0; font-size: 0.86em; color: var(--muted); line-height: 1.4;">Windows 10/11 x64 · Python 3.10+ · 支持微信 4.x &amp; QQNT 9.9.x</p>
  </div>
  <div style="display: flex; flex-wrap: wrap; gap: 0.65rem; align-items: center;">
    <a href="https://github.com/yibinlin6/Chat-history-reader/archive/refs/heads/main.zip" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: var(--accent); color: var(--paper); padding: 0.45rem 1rem; border-radius: 8px; font-weight: 600; font-size: 0.88em; line-height: 1.5; text-decoration: none;">下载 ZIP 压缩包</a>
    <a href="https://github.com/yibinlin6/Chat-history-reader" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: var(--paper); color: var(--ink); border: 1px solid var(--line); padding: 0.45rem 1rem; border-radius: 8px; font-weight: 500; font-size: 0.88em; line-height: 1.5; text-decoration: none;">GitHub 仓库</a>
  </div>
</div>

---

## 一、为什么原来读不了，现在是怎么解决的？

微信 4.x 和 QQNT 9.9.x 虽然都把聊天记录存在本地数据库里，但默认都是加密的，平时直接打不开；而且客户端开着的时候，刚收发的消息会先停在临时日志里，没那么快写回主库。就算解开了加密，里面的数据依然是二进制数据库格式，还夹杂着压缩过的长文本和客户端自定义的编码结构——人没法直接翻，直接丢给 AI 也看不懂。

这个工具做的事情很直接：把「读取密钥 → 拷贝副本解密 → 解析消息内容 → 提供网页与导出」串成一条本地脚本。双击运行后，它会把整理好的记录同时输出到**本地网页界面**、**本机 HTTP 接口**和 **TXT / CSV 文件**里，而且**启动后后台会每 5 秒自动捕捉一次微信与 QQ 的最新消息并增量刷新**。

---

## 二、工具由什么组成？（输入与输出）

整个目录只有几个 Python 脚本和一个单页前端，不依赖 Node.js，也不需要联网，各部分分工如下：

| 模块 | 对应文件 | 输入 | 作用与输出 |
| :--- | :--- | :--- | :--- |
| **启动入口** | `start.bat`、`start.ps1`、`path_utils.py` | 命令行参数、客户端数据路径 | 检查 Python 依赖，自动定位微信和 QQ 的数据目录，按顺序串起提钥、解密和启动服务。 |
| **只读提钥** | `extract_keys_v4.py`、`extract_keys_qq.py` | 已登录的微信 / QQ 进程 | 只读获取本地数据库密钥，保存到工具根目录的 `wx4_keys.json` 和 `qq_keys.json`。 |
| **副本解密** | `decrypt_final_v4.py`、`decrypt_qq.py` | 密钥文件 + 原加密数据库 | 先拷贝原库快照再解密（不改原文件），输出**明文 SQLite 数据库（`*.decrypted.db`）**。 |
| **查询与接口** | `models.py`、`db_service.py`、`qq_db_service.py`、`api_server.py` | 明文解密库 | 把微信和 QQ 的聊天记录统一解析成易读格式，提供 `127.0.0.1:5050` 本地接口，并**每 5 秒自动捕捉新消息并刷新**。 |
| **本地网页** | `web/index.html`、`web/vendor/*` | 本地接口返回的 JSON | 离线版 Vue 3 + Element Plus 单页界面，支持切换微信/QQ、搜索、筛选和一键导出 **CSV / TXT**。 |

### 1. 解密出来的文件存在哪？会越积越多吗？

微信和 QQ 解密后的产物都是**标准的明文 SQLite 数据库（`*.decrypted.db`）**，存放位置略有区别：
- **微信 4.x**：放在微信原本的 `db_storage` 各子目录下（如 `contact.decrypted.db`、`session.decrypted.db`、`message_*.decrypted.db`），与原文件同级，但不改动原库。
- **QQNT 9.9.x**：全部独立存放在工具目录的 `.cache/qq/<你的QQ号>/` 下（`nt_msg.decrypted.db`、`group_info.decrypted.db`、`profile_info.decrypted.db`），不会往 QQ 原目录写任何东西。

**不用担心占满硬盘**：每次刷新或重新解密，都会直接覆盖更新同一份 `*.decrypted.db`，电脑里永远只保留截止到当前最新的一份完整记录，不会今天一份、明天一份地堆积；只有你在网页上手动点「导出 CSV / 导出 TXT」下载的文件，才会按次保存。

### 2. 二进制文件 AI 能直接读吗？怎么喂给 AI 最省事？

`*.decrypted.db` 虽然已经解密，但本质上仍是**二进制数据库文件**，AI Agent 没法像读 `.txt` 一样直接打开看；就算让 AI 写脚本去查 SQLite，里面还有微信压缩过的正文和 QQ 自定义的编码字段，很容易解析出错。

所以最省心的做法，是直接用工具整理好的两个出口：
1. **调本机 HTTP API**：直接请求 `http://127.0.0.1:5050/api/v1/chatlog?source=wx|qq&talker=<会话ID>&format=text`（或 `format=json`），拿到的就是带时间、昵称和正文的干净文本；
2. **网页一键导出 TXT / CSV**：选好会话和时间段直接导出 `.txt` 或带 UTF-8 BOM 的 `.csv`（Windows 下用 Excel 打开不乱码），拖给自己的脚本或 AI 工具即可分析。

![原始二进制数据库与本地 API/导出对接 AI Agent 对比](../../assets/local-chat-viewer/agent-workflow.jpg)

---

## 三、界面效果与日常用法

### 1. 界面预览

启动后浏览器打开 `http://127.0.0.1:5050/`，顶部可以随时切换 **微信 / QQ**，支持按会话、联系人、群聊浏览，按日期和关键词过滤，以及全库搜索和一键导出：

![本地只读聊天记录查看器界面效果示意](../../assets/local-chat-viewer/webui-preview.jpg)

### 2. 日常怎么用？

- **环境要求**：Windows 10 / 11 x64，Python 3.10+。
- **获取工具**：点击上方按钮直接下载 ZIP 解压，或通过终端拉取仓库：

```powershell
git clone https://github.com/yibinlin6/Chat-history-reader.git
cd Chat-history-reader
```

- **首次使用**：保持微信 4.x 和/或 QQNT 9.9.x 处于**已登录状态**，右键 `start.bat`（必要时以管理员身份运行），把密钥提取并保存到 `wx4_keys.json` / `qq_keys.json`。
- **以后日常使用**：只要密钥文件还在，想查记录时**直接双击一次 `start.bat`**（或在终端跑 `.\start.ps1`）就行——哪怕没开微信/QQ 或没登录，也能直接翻截至上次关闭时的历史记录；如果客户端在线，**启动后后台每 5 秒会自动捕捉最新消息并刷新**，看完直接关掉终端窗口即可。

常用可选参数：

```powershell
# 只看微信 或 只看 QQ
.\start.ps1 -Source wx
.\start.ps1 -Source qq

# 已经解密过，跳过提钥与解密直接秒开页面
.\start.ps1 -SkipExtract -SkipDecrypt

# 手动指定目录或端口
.\start.ps1 -DbStorage "<db_storage路径>" -QqDb "<nt_db路径>" -Port 5050
```

给脚本或 AI 调用的常用本地 `GET` 接口（均支持 `source=wx|qq`）：
- `/api/v1/sources`：查看已就绪的数据源
- `/api/v1/session?source=wx|qq&keyword=&limit=50`：会话列表
- `/api/v1/contact?source=wx|qq&keyword=&limit=50` / `/api/v1/chatroom?source=wx|qq&keyword=&limit=50`：联系人与群聊列表
- `/api/v1/chatlog?source=wx|qq&talker=<id>&time=2026-01-01,2026-12-31&format=json|csv|text`：查询或导出指定会话记录
- `/api/v1/search?source=wx|qq&keyword=<text>`：全库关键词搜索
- `/api/v1/refresh`：手动触发一次同步刷新

### 3. 实测顺手修掉的两个小 Bug

实际用下来很顺，只遇到并顺手修了两个小问题：一个是单页 HTML 里 `<el-date-picker ... />` 用了自闭合写法，浏览器解析时把后面的关键词搜索和「导出 CSV / 导出 TXT」按钮全吞掉了，改成标准闭合标签并固定日期框宽度后工具栏就完整显示了；另一个是之前如果提钥失败（拿到 0 个密钥），脚本会把原本有效的密钥文件覆写为空，导致后续自动刷新失效，现在改成提取不到新密钥时保留旧文件，省去了反复重提的麻烦。

---

## 四、隐私与安全说明：这个工具会窃取聊天记录吗？

聊天记录属于很私密的数据，用这类工具之前大家最关心的还是安不安全：

<div style="background: var(--soft-blue); border: 1px solid color-mix(in srgb, var(--accent) 26%, var(--line)); border-left: 4px solid var(--accent); border-radius: 12px; padding: 1.25rem 1.45rem; margin: 1.25rem 0; color: var(--ink); line-height: 1.75;">
  <p style="margin: 0 0 0.75rem 0; font-weight: 600; color: var(--accent);">结论：不会。工具全程只在你本机只读运行，不联网、不注入、不修改原文件。</p>
  <ul style="margin: 0; padding-left: 1.25rem; color: var(--text);">
    <li style="margin-bottom: 0.45rem;"><strong style="color: var(--ink);">完全离线，绝不上传</strong>：本地服务只监听 <code style="background: var(--paper); border: 1px solid var(--line); border-radius: 5px; padding: 0.1em 0.42em; font-size: 0.88em; color: var(--ink);">127.0.0.1:5050</code>，外网和局域网都访问不到；前端的 Vue 3 和 Element Plus 也全部打包在本地 <code style="background: var(--paper); border: 1px solid var(--line); border-radius: 5px; padding: 0.1em 0.42em; font-size: 0.88em; color: var(--ink);">web/vendor/</code> 目录里，断网照常运行。</li>
    <li style="margin-bottom: 0.45rem;"><strong style="color: var(--ink);">只读不改原库</strong>：提钥过程只做只读内存读取，不注入微信或 QQ；解密前都会先拷贝临时副本，不会破坏原本的聊天数据。</li>
    <li style="margin-bottom: 0.45rem;"><strong style="color: var(--ink);">代码透明，依赖极简</strong>：所有逻辑都在几个明文 Python 脚本和一个 HTML 文件里，只用到了 <code style="background: var(--paper); border: 1px solid var(--line); border-radius: 5px; padding: 0.1em 0.42em; font-size: 0.88em; color: var(--ink);">flask</code>、<code style="background: var(--paper); border: 1px solid var(--line); border-radius: 5px; padding: 0.1em 0.42em; font-size: 0.88em; color: var(--ink);">pycryptodome</code>、<code style="background: var(--paper); border: 1px solid var(--line); border-radius: 5px; padding: 0.1em 0.42em; font-size: 0.88em; color: var(--ink);">zstandard</code> 三个常见库，随时可以自己核对源码。</li>
    <li style="margin-bottom: 0.45rem;"><strong style="color: var(--ink);">明文仅留本机，用完可清空</strong>：运行后产生的 <code style="background: var(--paper); border: 1px solid var(--line); border-radius: 5px; padding: 0.1em 0.42em; font-size: 0.88em; color: var(--ink);">wx4_keys.json</code>、<code style="background: var(--paper); border: 1px solid var(--line); border-radius: 5px; padding: 0.1em 0.42em; font-size: 0.88em; color: var(--ink);">qq_keys.json</code>、<code style="background: var(--paper); border: 1px solid var(--line); border-radius: 5px; padding: 0.1em 0.42em; font-size: 0.88em; color: var(--ink);">.cache/</code> 以及微信 <code style="background: var(--paper); border: 1px solid var(--line); border-radius: 5px; padding: 0.1em 0.42em; font-size: 0.88em; color: var(--ink);">db_storage</code> 下的 <code style="background: var(--paper); border: 1px solid var(--line); border-radius: 5px; padding: 0.1em 0.42em; font-size: 0.88em; color: var(--ink);">*.decrypted.db</code> 相当于聊天明文，切勿外传或提交到 Git；不需要留存时关掉终端直接删掉即可。</li>
    <li style="margin-bottom: 0;"><strong style="color: var(--ink);">配合云端 AI 使用时的提醒</strong>：工具本身不联网，但如果你把导出的记录或接口结果交给云端大模型分析，发出去的那部分内容会进入对应模型服务商；特别私密的对话建议先筛选脱敏，或只用本地模型处理。</li>
  </ul>
</div>
