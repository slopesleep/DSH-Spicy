# DSH-Spicy · 云端视频分支

基于 [kingcharleslzy-ai/DSH-Spicy](https://github.com/kingcharleslzy-ai/DSH-Spicy) 的独立修改版。保留 Apache-2.0 许可和原作者、第三方声明，详见 [NOTICE](NOTICE)。此分支把 H3 单镜推理扩展到 Linux SSH，保留 Windows 工作台与本地 Qwen。没有附带云服务、凭据或模型。

- [Linux SSH 与 GCE 空闲停机](docs/H3-CLOUD.md) · [H3 视频设置](docs/VIDEO.md) · [English](README.en.md)
- 图像和视频共用预览与参数布局。生成时显示队列、节点步数和耗时。移除隐私筛选和独立视频库，**原来未收藏的普通图片会出现在全部作品中**。不会删除已有媒体。
- 此分支的包名与上游一致。安装前备份原插件和配置，勿同时加载两个同名插件。上游市场安装包不包含这些修改。

## NSFW 创作可以做什么

| 创作环节 | 在 DSH-Spicy 中怎么做 |
| --- | --- |
| 成人向写真与插画 | 用提示词生成成年虚构角色的定妆照，加载后端支持的 LoRA 统一画风，或用蒙版只重绘服饰、背景等选区。 |
| 从写真到动态镜头 | 将满意的作品作为 H3 质量档的参考图，描述镜头运动、人物动作与声音，生成可直接播放的 MP4。 |
| 多镜头叙事 | 让 Agent 用角色卡和参考图维持人物造型，按分镜生成片段。逐镜审看、重做，再加旁白、剪辑并导出母版。 |

## 安装

在仓库根目录使用 Node.js 22 或更新版本和 npm 构建。插件默认沿用原安装的数据目录。上游的 Windows 实测结果仅供参考。

```sh
npm ci
npm pack
dsh plugin --profile desktop add ./dsh-qwen-studio-3.1.4-cloud.1.tgz
```

安装后按宿主提示重新加载。此分支更新器检查 fork 的正式 Release，新配置默认关闭自动检查和自动安装。独立视频插件与合并包共用工具名，迁移前请先看 [迁移说明](AGENTS.md#旧插件迁移与回退)。

## 打开左栏「创作」，或直接在对话里说

| 要做什么 | 可以这样说 | 交付结果 |
| --- | --- | --- |
| 画图、局部重绘或参考编辑 | 把这只蓝色陶杯改成水彩，保留把手和构图。 | 图像附件、图库记录、任务 ID |
| 拍一个单镜 | 用刚画的杯子做参考，拍 5 秒热气升起的镜头，保留环境声。 | H3 质量档 MP4、对话播放器 |
| 制作完整影片 | 做一支 60 秒的陶艺短片，人物跨镜一致，配中文旁白。 | 角色卡、分镜工程、逐镜审片、剪辑母版 |

图像页支持 LoRA、ControlNet、蒙版、预设、检索和批量任务；视频页支持 480p / 768p、Turbo / 质量档、1–9 张参考图、任务进度和本地播放。参考图用质量档，单镜可请求 1–15 秒。长片由对话 Agent 推进，先审代表镜，通过对话交付母版。


首次在 Windows NVIDIA 电脑同时部署图像和视频，可从 [Windows 双模型部署与验收](docs/WINDOWS-LOCAL.md) 开始。视频默认进入创作页，[高级设置](docs/VIDEO.md#视频创作的高级设置)可指定画幅、种子和质量档步数。

## 按设备选择模型

| 运行位置 | 配置内容 | 从这里开始 |
| --- | --- | --- |
| Apple Silicon Mac 本机 | MFLUX、完整 Qwen checkpoint | [本机图像部署](docs/SETUP.md) |
| 本机或远程 NVIDIA | Qwen ComfyUI、专用网关、按需 SSH | [图像服务器部署](docs/REMOTE.md) |
| Windows 本机或 SSH、Linux SSH | MiniMax H3、对应权重、ComfyUI、工作流核对 | [视频模型部署](docs/H3-SETUP.md) |
| macOS 剪辑端 + Windows GPU | FFmpeg、工程目录、系统旁白、角色库 | [长片剪辑与旁白](docs/H3-SETUP.md#长片剪辑与旁白) |

插件随包提供工作流、桥接和技能。权重、算力、连接和作品由安装者自行管理。可以只配置要用的功能。

## 给安装插件的 Agent

> 请先读仓库根目录 AGENTS.md，检查我当前的 DSH profile 和已有模型。按 studio-model-setup 配置我选择的后端，告诉我哪些检查已通过，再用我指定的素材完成一次创作。

| 自动注册的技能 | 何时使用 |
| --- | --- |
| [studio-model-setup](skills/studio-model-setup/SKILL.md) | 安装、升级、模型与连接诊断 |
| [studio-creation](skills/studio-creation/SKILL.md) | 选择创作流程，将 Qwen 附件交给 H3 |
| [qwen-image](skills/qwen-image/SKILL.md) | 图像、编辑、资源、预设、批量与任务恢复 |
| [h3-video](skills/h3-video/SKILL.md) | 单镜生成、查询与取片 |
| [h3-long-film](skills/h3-long-film/SKILL.md) | 角色、分镜、重做、旁白、审片和交付 |

## 实际图像示例

| 参考照片 | Qwen 原生参考编辑 |
| --- | --- |
| <img src="docs/media/reference-cup.png" width="275" alt="蓝色陶杯参考照片"> | <img src="docs/media/mlx-native-edit.png" width="275" alt="保留杯形的水彩输出"> |

示例来自此前 Qwen 图像版的本机 MLX 实测。原图与编辑图的署名和 CC BY-SA 条款见 [素材说明](docs/media/CREDITS.md)。[图像操作与参数](docs/SETUP.md) · [单镜与成片预览](docs/VIDEO.md) · [历史验证记录](docs/VERIFICATION.md) · [更新记录](CHANGELOG.md)。

开发环境使用 Node 22.19+ 或 24+、Python 3.12。执行 `npm ci --ignore-scripts`、`npm run check`、`npm run check:privacy`、`npm run check:package`。第三方组件归属见 [NOTICE](NOTICE)，模型许可见各模型卡。
