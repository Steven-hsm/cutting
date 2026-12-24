'use strict';

const { app } = require('electron');
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');

const EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp'];
const VERB_KEY = 'CuttingAddSticker';
const REG_ROOT = 'HKCU:\\Software\\Classes\\SystemFileAssociations';

function psQuote(value) {
  return `'${String(value == null ? '' : value).replace(/'/g, "''")}'`;
}

function runPowerShell(script, timeout = 15000) {
  return new Promise((resolve) => {
    const encoded = Buffer.from(script, 'utf16le').toString('base64');
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
      { timeout, windowsHide: true },
      (error, stdout, stderr) => {
        if (error) {
          resolve({
            ok: false,
            error: String(stderr || error.message || '注册表操作失败').trim().slice(0, 300),
          });
          return;
        }
        resolve({ ok: true, output: String(stdout || '').trim() });
      }
    );
  });
}

/** 资源管理器右键菜单实际执行的命令（未打包时带上应用目录） */
function buildLaunchCommand() {
  // 便携版每次运行会解压到临时目录，右键菜单必须指向用户启动的那个便携 exe
  const portableExe = process.env.PORTABLE_EXECUTABLE_FILE;
  const executable =
    portableExe && fs.existsSync(portableExe) ? portableExe : process.execPath;
  const parts = [`"${executable}"`];
  if (!app.isPackaged) {
    parts.push(`"${app.getAppPath()}"`);
  }
  parts.push('--add-sticker "%1"');
  return parts.join(' ');
}

function iconPath() {
  // 打包后图标位于 exe 资源里或 asar 内，资源管理器无法直接从 asar 读取，
  // 因此正式版直接引用 exe 图标；开发模式使用源码目录里的 ico 文件。
  const portableExe = process.env.PORTABLE_EXECUTABLE_FILE;
  if (portableExe && fs.existsSync(portableExe)) return `"${portableExe}",0`;
  if (app.isPackaged) return `"${process.execPath}",0`;
  return `"${path.join(__dirname, '..', '..', 'assets', 'icon.ico')}"`;
}

/**
 * 在 HKCU 下写入/移除图片文件的右键菜单「添加到表情包」。
 * 只修改当前用户注册表，不需要管理员权限。返回 Promise<{ok, error?}>。
 */
async function setEnabled(enabled) {
  if (enabled) {
    const command = buildLaunchCommand();
    const exts = EXTENSIONS.map((ext) => psQuote(ext)).join(',');
    const script = `
$ErrorActionPreference = 'Stop'
$root = ${psQuote(REG_ROOT)}
$verb = ${psQuote(VERB_KEY)}
$label = ${psQuote('添加到表情包')}
$icon = ${psQuote(iconPath())}
$command = ${psQuote(command)}
foreach ($ext in @(${exts})) {
  $key = Join-Path $root ($ext + '\\shell\\' + $verb)
  New-Item -Path $key -Force | Out-Null
  Set-Item -Path $key -Value $label
  New-ItemProperty -Path $key -Name 'Icon' -Value $icon -PropertyType String -Force | Out-Null
  New-ItemProperty -Path $key -Name 'MultiSelectModel' -Value 'Document' -PropertyType String -Force | Out-Null
  $cmdKey = Join-Path $key 'command'
  New-Item -Path $cmdKey -Force | Out-Null
  Set-Item -Path $cmdKey -Value $command
}
Write-Output 'OK'
`;
    return runPowerShell(script);
  }

  const exts = EXTENSIONS.map((ext) => psQuote(ext)).join(',');
  const script = `
$ErrorActionPreference = 'Continue'
$root = ${psQuote(REG_ROOT)}
$verb = ${psQuote(VERB_KEY)}
foreach ($ext in @(${exts})) {
  $key = Join-Path $root ($ext + '\\shell\\' + $verb)
  if (Test-Path -Path $key) {
    Remove-Item -Path $key -Recurse -Force -ErrorAction SilentlyContinue
  }
}
Write-Output 'OK'
`;
  return runPowerShell(script);
}

module.exports = { EXTENSIONS, buildLaunchCommand, setEnabled };
