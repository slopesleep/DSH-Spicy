# DSH-Spicy · Cloud video fork

Modified by slopesleep from [DSH-Spicy](https://github.com/kingcharleslzy-ai/DSH-Spicy). See [NOTICE](NOTICE) and [LICENSE](LICENSE). Build this fork with `npm ci` and `npm pack` in the checkout. Back up your current plugin before installing the local TGZ under the same package name. Upstream releases do not include these changes.

This version adds [Linux SSH video inference](docs/H3-CLOUD.md), a job-scoped progress display and an opt-in idle guard for dedicated GCE hosts. The separate video library and private image filter are removed. Existing non-favorite images are visible in All. No media is deleted.

Windows NVIDIA users can deploy both models on the DSH machine. The Windows walkthrough includes model downloads, loopback configuration and checks for the first image and video. [Windows setup and tested results (Chinese)](docs/WINDOWS-LOCAL.md)

## Choose a backend

| Task | Runtime | Setup |
| --- | --- | --- |
| Qwen images, native editing, LoRA and masks | Apple Silicon, Python 3.12, MFLUX and a full checkpoint | [Local image setup](docs/SETUP.md) |
| Self-hosted Qwen images | NVIDIA server or same-machine gateway, ComfyUI, direct connection or SSH | [GPU gateway](docs/REMOTE.md) |
| H3 clips with sound | Windows NVIDIA and ComfyUI on the DSH machine or over SSH | [Video weights, node check and connection](docs/H3-SETUP.md) |
| Multi-shot film with narration | POSIX editing host, FFmpeg, Python and writable project storage. The bundled speech backend uses macOS system voices. | [Film setup](docs/H3-SETUP.md) |

The plugin ships code and workflows. Obtain the models for your selected backend under their respective licenses.

## Work with the agent

- **“Paint a blue ceramic cup in watercolor.”** The image tool returns a gallery job and an image attachment. Use the attachment ID as the reference for a quality-mode video.
- **“Make that cup steam for five seconds, with room ambience.”** The H3 tool takes the ordered references and requested duration, then returns a job ID and playable MP4. Resume unfinished shots by ID.
- **“Make a one-minute pottery film with the same potter throughout.”** The agent creates character cards and a timed shot list, reviews real clips, revises rejected shots, renders the master and can record a final audiovisual review against the file hash.

Five skills register with DSH: [model setup](skills/studio-model-setup/SKILL.md), [creative routing](skills/studio-creation/SKILL.md), [image tools](skills/qwen-image/SKILL.md), [H3 single shots](skills/h3-video/SKILL.md), and [multi-shot filmmaking](skills/h3-long-film/SKILL.md). [Release history](CHANGELOG.md) · [Third-party notices](NOTICE).
