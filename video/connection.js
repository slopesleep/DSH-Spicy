// Modified by slopesleep for the DSH-Spicy cloud fork. See NOTICE.
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, win32 } from 'node:path';

export const dataHome = process.env.DSH_HOME || join(homedir(), '.dsh');

export async function connection() {
  const dir = join(dataHome, 'h3-video');
  const file = process.env.DSH_H3_CONFIG || join(dir, 'connection.json');
  let config;
  try {
    // Keep the original Windows launcher configuration untouched.
    let profile;
    if (!process.env.DSH_H3_CONFIG) {
      const cloud = await readFile(join(dir, 'cloud.json'), 'utf8')
        .catch(err => { if (err.code !== 'ENOENT') throw err; });
      if (cloud !== undefined) profile = JSON.parse(cloud.replace(/^\uFEFF/, ''));
    }
    config = profile?.enabled === true
      ? {...profile, transport:'ssh-linux'}
      : JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
  } catch (error) {
    if (error instanceof SyntaxError) throw Error('视频连接配置 JSON 格式无效。');
    if (error.code === 'ENOENT') throw Error('请先在 DSH 数据目录的 h3-video/connection.json 配置 GPU 工作台，详见插件 README。');
    throw error;
  }
  return resolveConnection(config);
}

export function resolveConnection({ transport, python, sshHost, worker }) {
  const port = worker?.port ?? 8188;
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('无效的 ComfyUI 端口');
  if (transport === 'ssh-linux') {
    if (typeof sshHost !== 'string' || !/^[a-z0-9][a-z0-9_.-]*$/i.test(sshHost || '') ||
        typeof python !== 'string' || !/^\/[a-z0-9._/-]+$/i.test(python) ||
        typeof worker?.studioDir !== 'string' || !worker.studioDir.startsWith('/'))
      throw Error('请检查 SSH 主机别名和 Linux Python、ComfyUI 绝对路径。');
    if (worker.startupTask) throw Error('Linux 请用 systemd 管理 ComfyUI。');
    return { cmd:'ssh', transport, sshHost, worker, argv:['-T','-o','BatchMode=yes',
      '-o','ConnectTimeout=10','-o','ServerAliveInterval=15','-o','ServerAliveCountMax=3',
      sshHost, python + ' -X utf8 -'] };
  }
  if (!worker?.studioDir || !python || !win32.isAbsolute(python))
    throw Error('需要配置 GPU 主机上的 Python 绝对路径和 worker.studioDir。');
  if (transport === 'local' && process.platform === 'win32')
    return { transport, cmd: python, argv: ['-X', 'utf8', '-'], worker };
  // Windows OpenSSH invokes its default shell on the remote command. Limit the
  // interpolated executable to a plain drive path before quoting it for cmd.
  if (transport !== 'ssh' || !/^[A-Za-z0-9][A-Za-z0-9_.-]*$/u.test(sshHost || '') ||
      !/^[A-Za-z]:[\\/][\p{L}\p{N} _.()\\/-]+\.exe$/iu.test(python))
    throw Error('请检查连接方式、SSH 主机别名与 Windows Python 路径。');
  const command = 'cmd.exe /d /s /c ""' + win32.normalize(python) + '" -X utf8 -"';
  const argv = ['-T', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', '-o',
    'ServerAliveInterval=15', '-o', 'ServerAliveCountMax=3', sshHost, command];
  return { transport, cmd: 'ssh', sshHost, argv, worker };
}
