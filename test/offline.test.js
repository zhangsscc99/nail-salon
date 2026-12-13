import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const build = fileURLToPath(new URL('../.douyin-interact-bridge-cli/build/', import.meta.url));

test('检查生成产物的离线业务资源和平台入口', { skip: existsSync(build) ? false : '先执行 CLI check 生成产物' }, () => {
  const files = readdirSync(build, { recursive: true });
  for (const file of ['game.js', 'detail/game.js', 'fonts/NotoSansSC-Subset.ttf', 'detail/assets/tap.mp3', 'detail/assets/finish.mp3']) {
    assert.ok(files.includes(file), file);
  }
  for (const file of files.filter(f => /\.(js|json|html|css)$/.test(f))) {
    const code = readFileSync(join(build, file), 'utf8');
    if (file === 'game.js') {
      // CLI bootstrap includes the SDK archive endpoint and the local browser origin.
      const urls = code.match(/https?:\/\/[a-z0-9.-]+/gi) || [];
      for (const url of urls) assert.ok(['https://game.local', 'https://webcast.amemv.com'].includes(url), url);
    } else {
      assert.doesNotMatch(code, /https?:\/\//i, file);
    }
  }
});
