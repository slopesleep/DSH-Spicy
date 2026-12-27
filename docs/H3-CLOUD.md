# H3 接入 Linux GPU 工作台

此分支为单镜视频增加 Linux SSH 支持。图像继续沿用 Qwen 配置。插件只连接已开机的机器，不申请资源、不保存云账号密钥、不替你启动收费实例。多镜头剪辑仍受原宿主平台限制。

## 在远端准备 ComfyUI

使用能运行 H3 的 GPU、Python 3.11+、匹配的 PyTorch 和 ComfyUI。以下假设同一个非 root 用户通过 SSH 登录并运行 ComfyUI。将示例目录替换为实际远端绝对路径。模型文件、许可和不同档位见 [H3 权重表](H3-SETUP.md)。分发包不含权重。首次测试可选 480p Turbo 短片，需要对应 LoRA。24 GB 显存下需实测内存卸载及可用档位。

```sh
cd /opt/ComfyUI
.venv/bin/python -m pip install psutil
.venv/bin/python main.py --listen 127.0.0.1 --port 8188 --lowvram
```

先在前台核对启动日志。长期使用可由 systemd 管理上述命令，WorkingDirectory 必须是含 main.py 的实际目录。不要把 8188 开放到公网。确保 ComfyUI 支持自定义 prompt_id，视频工作流节点和模型文件名与服务器一致。Linux 下不配置 Windows 的 startupTask。连接检测只查 /system_stats，提交时还会校验工作目录和端口归属。

## 在 DSH 电脑启用

1. 配置 OpenSSH 别名（示例为 h3-vm），核实主机指纹并完成公钥登录。验证 `ssh -o BatchMode=yes h3-vm hostname`。需要允许到远端回环端口的 SSH 转发。不要将私钥、个人路径或真实主机配置提交到仓库。
2. 在 DSH 数据目录（通常为 `~/.dsh`）的 `h3-video/cloud.json` 写入以下内容。原有 Windows 的 `connection.json` 保持不变。

```json
{
  "enabled": true,
  "sshHost": "h3-vm",
  "python": "/opt/ComfyUI/.venv/bin/python",
  "worker": {"studioDir": "/opt/ComfyUI", "port": 8188}
}
```

3. 重开创作页，进入视频，检查显示 Linux · SSH，点击「检测连接」。首次生成前确认这是预期的目标。若设置过 DSH_H3_CONFIG，它优先于上述两个文件，此时在指定文件中显式配置 transport 为 ssh-linux。仅在没有任务时切换，将 enabled 设为 false 并重新打开页面即可恢复原配置。
4. 提示词、工作流、种子和所选参考素材会传到该主机。图片可留存在 ComfyUI 的 input/dsh-h3-ref，任务回执和成片可留存在 user/dsh-h3-video 和 output/dsh-h3-video。成片通过 SSH 取回、校验后保存到 DSH 数据目录的 attachments/videos/h3。保留本机数据，云端文件请按需另行清理。

页面使用 [ComfyUI WebSocket 消息](https://docs.comfy.org/development/comfyui-server/comms_messages) 显示当前节点的步数。串行队列显示等待位置。断线或重启后可按原任务 ID 轮询，不自动重投。保留远端 ComfyUI 运行至取回成片，重启可能清空尚未写入回执的历史记录。若已生成而未取回，在远端输出目录按任务 ID 查找。关闭页面、停止跟踪和释放模型均不会终止云实例。

## Google Compute Engine 费用保护

**按量付费账号无法保证赠金用完立即停机。** 磁盘等资源可能持续计费，预算提醒有延迟。先核实赠金范围、余额和到期时间。为专用测试实例设置 [最长运行时长](https://docs.cloud.google.com/compute/docs/instances/limit-vm-runtime)，例如创建时使用 `--max-run-duration=2h --instance-termination-action=STOP`。运行时限每次重新开机会重置，可能打断任务。核查实际停止时间和实例状态。

另提供可选的远端空闲关机脚本。只适用于专用的、可安全关机的 GCE Linux 实例。它只观察指定 ComfyUI 的运行和等待队列，无法感知其他用户、文件下载、SSH 操作、模型安装或其它进程。若需要较长传输或人工维护，请停用该服务。初次部署不要在准备模型时启用。

- 演练用 `python3 scripts/h3-gce.py --idle-minutes 5`。连续空闲五分钟后打印提示并退出。端口不可达或队列未知时重新计时。
- 仅在决定启用整机关机后，在该实例上设置自定义元数据 `dsh-h3-idle-stop=enabled`。将审阅过的脚本作为 root 所有、普通用户不可写的文件安装到 /usr/local/sbin/h3-gce.py。以下为 /etc/systemd/system/h3-idle.service 示例，修改端口或分钟数后按需启用。

```ini
[Unit]
Description=Idle shutdown for dedicated H3 instance
After=network-online.target
Wants=network-online.target

[Service]
ExecStart=/usr/bin/python3 -I /usr/local/sbin/h3-gce.py --port 8188 --idle-minutes 5 --poweroff-dedicated-gce
Restart=on-failure
RestartSec=60
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true

[Install]
WantedBy=multi-user.target
```

运行 `sudo systemctl daemon-reload` 和 `sudo systemctl enable --now h3-idle.service` 后检查日志。用 `sudo systemctl disable --now h3-idle.service` 停用，随后移除元数据标记。脚本无法取代 GCE 运行时限和账单检查。云端未部署该服务时绝不会因本地插件安装自动生效。

## 无 GPU 测试

Windows 下在仓库根目录运行 `node tests/h3-loopback.mjs`。可用 QWEN_TEST_PYTHON 指向已安装 aiohttp 和 psutil 的 Python 3.11+。测试在独立临时目录模拟 ComfyUI，检查文生、参考图上传、实时进度和取片校验。返回值为测试字节，不验证实际编解码、SSH 登录或 GPU 性能。
