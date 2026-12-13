// 用 Chrome 的调试管道跑无头验收，保留 node --test 零 npm 依赖。
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';

export async function chrome(t) {
  const executable = process.env.CHROME_BIN || [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ].find(existsSync);
  if (!executable) throw new Error('请用 CHROME_BIN 指定 Chrome 或 Chromium 可执行文件');
  const profile = mkdtempSync(join(tmpdir(), 'salon-chrome-'));
  const child = spawn(executable, [
    '--headless', '--no-first-run', '--no-default-browser-check', '--remote-debugging-pipe',
    '--user-data-dir=' + profile, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const closed = once(child, 'close');
  t.after(async () => {
    child.kill();
    child.stdio[4].destroy();
    await closed;
    rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
  });

  // CDP 管道以 NUL 分隔消息。按顺序发命令，跳过无关的浏览器事件。
  const input = child.stdio[4].setEncoding('utf8')[Symbol.asyncIterator]();
  let buffer = '', id = 0, sessionId;
  async function send(method, params = {}) {
    child.stdio[3].write(JSON.stringify({ id: ++id, method, params, sessionId }) + '\0');
    for (;;) {
      while (!buffer.includes('\0')) {
        const { value, done } = await input.next();
        if (done) throw new Error('Chrome 提前退出，当前命令 ' + method);
        buffer += value;
      }
      const end = buffer.indexOf('\0');
      const message = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      if (message.id !== id) continue;
      if (message.error) throw new Error(method + ' ' + message.error.message);
      return message.result;
    }
  }
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  sessionId = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 780, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  return send;
}
