/**
 * 优菈 TTS 桥接服务
 *
 * 插件把 { voice, emotion, style, params, text } POST 到本服务,
 * 本服务用 Windows 系统语音(SAPI)把 text 念出来。
 *
 * 为什么要桥接:whale-utero 的 Host 只会向 ttsEndpoint 发 HTTP POST,
 * 而系统 TTS 不是一个 HTTP 服务,所以中间加这一层。
 */
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync, readFileSync, existsSync, unlinkSync, appendFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SPEAK_PY = join(HERE, 'voice_bridge.py');

// Python 解释器:环境变量 > PATH 探测 > py 启动器。不绑定任何个人机器路径。
function resolvePython() {
  const env = process.env.EULA_TTS_PYTHON;
  if (env && existsSync(env)) return { cmd: env, prefix: [] };
  for (const cmd of ['python', 'python3']) {
    const r = spawnSync(cmd, ['--version'], { windowsHide: true, encoding: 'utf8' });
    if (r.status === 0) return { cmd, prefix: [] };
  }
  const py = spawnSync('py', ['-3', '--version'], { windowsHide: true, encoding: 'utf8' });
  if (py.status === 0) return { cmd: 'py', prefix: ['-3'] };
  return { cmd: env || 'python', prefix: [] };
}
const PY = resolvePython();
const TMP_PAYLOAD = join(HERE, '_payload.json');
const HOST = '127.0.0.1';
const PORT = 41889;
const LOG_FILE = join(HERE, '_bridge_log.txt');

// 直接用完整环境变量,让 edge-tts 自己处理代理/直连
// 之前删代理导致 "No audio was received"——微软 TTS 在某些网络环境需要代理
const CLEAN_ENV = { ...process.env };
function log(line) {
  try {
    appendFileSync(LOG_FILE, `[${new Date().toISOString()}] ${line}\n`, 'utf8');
  } catch { /* ignore */ }
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > 256 * 1024) { req.destroy(); resolve(''); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', () => resolve(''));
  });
}

const server = http.createServer(async (req, res) => {
  // 允许本机跨域(插件页面同源不同端口)
  res.setHeader('access-control-allow-origin', '*');
  res.setHeader('access-control-allow-headers', 'content-type');
  res.setHeader('access-control-allow-methods', 'POST, GET, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method === 'GET' && (req.url === '/' || req.url === '/health')) {
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: true, service: 'eula-tts-bridge', port: PORT }));
    return;
  }
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end('method-not-allowed');
    return;
  }

  const text = await readBody(req);
  let payload = {};
  try { payload = JSON.parse(text) || {}; } catch { /* 容错:纯文本也接受 */ }
  // DEBUG: 把收到的原始 payload 写到 log,看中文有没有乱码
  log(`got raw body=${text.slice(0,200)} parsed.text=${payload.text || '(none)'}`);
  const speakText = typeof payload.text === 'string' && payload.text.trim()
    ? payload.text.trim()
    : (text.trim() && !text.trim().startsWith('{') ? text.trim() : '');

  if (!speakText) {
    res.statusCode = 400;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: false, error: 'empty-text' }));
    return;
  }

  // 把参数和文本写进临时文件,避免命令行传中文乱码
  const job = {
    text: speakText,
    voice: payload.voice || '',
    engineVoice: payload.engineVoice || '',
    emotion: payload.emotion || '',
    style: payload.style || '',
    params: payload.params || {},
    ttsPitch: payload.ttsPitch || 0,
    ttsRate: payload.ttsRate || 0,
    ttsVolume: payload.ttsVolume || 0,
  };
  try {
    writeFileSync(TMP_PAYLOAD, JSON.stringify(job), 'utf8');
  } catch (e) {
    res.statusCode = 500;
    res.end(String(e && e.message ? e.message : e));
    return;
  }

  // audio 模式:等待合成完成,返回 mp3 base64 给前端播放器,不自动播放
  const wantAudio = payload.mode === 'audio';
  if (wantAudio) {
    const outFile = join(HERE, `_audio_${Date.now()}.mp3`);
    log(`audio: text="${speakText}" wantAudio=true -> ${outFile}`);
    const child = spawn(PY.cmd, [...PY.prefix, SPEAK_PY, TMP_PAYLOAD, '--out', outFile], {
      windowsHide: true,
      detached: false,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: CLEAN_ENV,
    });
    let stdoutBuf = '', stderrBuf = '';
    child.stdout?.on('data', (d) => { stdoutBuf += d.toString(); });
    child.stderr?.on('data', (d) => { stderrBuf += d.toString(); });
    child.on('error', (e) => { log(`spawn error: ${e.message}`); });
    child.on('exit', (code) => {
      try {
        const exists = existsSync(outFile);
        const size = exists ? statSync(outFile).size : -1;
        log(`exit code=${code} exists=${exists} size=${size}`);
        if (stdoutBuf) log(`stdout: ${stdoutBuf.replace(/\n/g,' | ').slice(0,300)}`);
        if (stderrBuf) log(`stderr: ${stderrBuf.replace(/\n/g,' | ').slice(0,500)}`);
        if (code === 0 && exists && size > 100) {
          const audio = readFileSync(outFile, 'base64');
          res.statusCode = 200;
          res.setHeader('content-type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ ok: true, audio, text: speakText, voice: job.voice, emotion: job.emotion }));
          try { unlinkSync(outFile); } catch { /* 清理临时文件 */ }
        } else {
          res.statusCode = 500;
          res.setHeader('content-type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ ok: false, error: 'synth-failed', code, size, stderr: stderrBuf.slice(0,200) }));
        }
      } catch (e) {
        log(`handler error: ${e.message}`);
        res.statusCode = 500;
        res.end(String(e && e.message ? e.message : e));
      }
    });
    return;
  }

  // 默认模式:异步念,不阻塞 HTTP 响应;交给 edge-tts Python 脚本合成并播放
  // 不硬编码代理:由 speak.py 健康检查代理,连不上自动回退直连
  const child = spawn(PY.cmd, [...PY.prefix, SPEAK_PY, TMP_PAYLOAD], {
    windowsHide: true,
    detached: true,
    stdio: 'ignore',
    env: CLEAN_ENV,
  });
  child.unref();

  res.statusCode = 200;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ ok: true, spoken: true, text: speakText, voice: job.voice, emotion: job.emotion }));
});

server.listen(PORT, HOST, () => {
  console.log(`[eula-tts-bridge] listening on http://${HOST}:${PORT}`);
});
