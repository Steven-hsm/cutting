'use strict';

// 编译 assets/win-helper.exe：用于表情面板唤出前记录前台窗口、隐藏面板后恢复焦点。
// 仅在 Windows 上需要；源码见 tools/win-helper.cs。

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const candidates = [
  path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe'),
  path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET', 'Framework', 'v4.0.30319', 'csc.exe'),
];

const compiler = candidates.find((item) => fs.existsSync(item));
if (!compiler) {
  console.error('未找到 .NET Framework 4.x 的 csc.exe，无法编译 win-helper.exe');
  process.exit(1);
}

const root = path.join(__dirname, '..');
const source = path.join(__dirname, 'win-helper.cs');
const target = path.join(root, 'assets', 'win-helper.exe');
fs.mkdirSync(path.dirname(target), { recursive: true });

const output = execFileSync(
  compiler,
  ['/nologo', '/optimize+', '/target:exe', `/out:${target}`, source],
  { encoding: 'utf8' }
);
if (output.trim()) console.log(output.trim());
console.log(`已生成 ${target}`);
