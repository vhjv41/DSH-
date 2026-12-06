# -*- coding: utf-8 -*-
"""
纯 edge-tts TTS 桥接(v1.9.2 简化版)

为什么删 VoiceStudio:
  GTX 1060 Pascal 架构 PyTorch 2.x 不再支持,所有神经网络引擎
  只能 CPU fallback + VoiceStudio CLI IPC bug + huggingface.co DNS 不通。
  等换显卡再开回来。

用法(被 server.mjs 通过 --out <path> 调用):
  python voice_bridge.py <payload.json> --out <output.mp3>
"""
import json
import os
import sys

# edge-tts 音色守卫:只允许大陆女声,其余一律回退晓晓
CN_FEMALE = {
    "zh-CN-XiaoxiaoNeural",
    "zh-CN-XiaoyiNeural",
    "zh-CN-liaoning-XiaobeiNeural",
}
DEFAULT_VOICE = "zh-CN-XiaoxiaoNeural"

# 情绪 → (rate%, volume%, pitch Hz)
# edge-tts 能力范围: rate ±100%, volume ±100%, pitch ±100Hz
# 扫参结论:温柔-15%rate让它慢下来像悄悄话;急切+10%rate让它着急;
# 高潮边缘+35%pitch让声音发颤像喘起来,但不能过40Hz否则破音
EMOTION_TONE = {
    "calm":        (-8,  -4,  +6),     # 平静:略慢+轻
    "tender":      (-15, -10, +20),    # 温柔:慢下来像耳语,音高微微飘
    "eager":       (+10, +6,  +28),    # 急切:快一点+亮一点
    "needy":       (-5,  +3,  +24),    # 渴求:略慢但声音里带甜
    "overwhelmed": (+15, +12, +35),    # 承受不住:加快+音量+音高都拉
    "climaxEdge":  (+12, +15, +40),    # 高潮边缘:最大音量+pitch40Hz边缘
}
DEFAULT_TONE = (-8, 0, +18)


def _clear_proxy():
    for _k in ("HTTPS_PROXY", "HTTP_PROXY", "ALL_PROXY",
               "https_proxy", "http_proxy", "all_proxy"):
        os.environ.pop(_k, None)


def _fmt(v, unit):
    return f"{int(v):+d}{unit}"


def _sanitize_voice(v):
    v = str(v or "").strip()
    return v if v in CN_FEMALE else DEFAULT_VOICE


def _resolve_proxy():
    proxy = (os.environ.get("EULA_TTS_PROXY")
             or os.environ.get("HTTPS_PROXY")
             or "http://127.0.0.1:8443")
    if not proxy:
        return None
    try:
        import socket
        from urllib.parse import urlparse
        parsed = urlparse(proxy)
        s = socket.socket(); s.settimeout(0.8)
        s.connect((parsed.hostname, parsed.port or 80)); s.close()
        return proxy
    except Exception:
        return None


def main():
    if len(sys.argv) < 2:
        print("用法: voice_bridge.py <payload.json> --out <output.mp3>", file=sys.stderr)
        return 2

    payload_path = sys.argv[1]
    out_path = None
    i = 2
    while i < len(sys.argv):
        if sys.argv[i] == "--out" and i + 1 < len(sys.argv):
            out_path = sys.argv[i + 1]; i += 2
        else:
            i += 1

    if not out_path:
        print("缺少 --out", file=sys.stderr); return 2

    try:
        with open(payload_path, "r", encoding="utf-8") as f:
            job = json.load(f)
    except Exception as e:
        print(f"payload 解析失败: {e}", file=sys.stderr); return 2

    text = str(job.get("text") or "").strip()
    if not text:
        return 0

    emotion = str(job.get("emotion") or "")
    params = job.get("params") or {}
    voice = _sanitize_voice(job.get("engineVoice") or job.get("voice"))

    try:
        speed = float(params.get("speed") or 1.0)
    except Exception:
        speed = 1.0

    rate, volume, pitch = EMOTION_TONE.get(emotion, DEFAULT_TONE)
    try:
        rate += int(float(job.get("ttsRate") or 0))
        volume += int(float(job.get("ttsVolume") or 0))
        pitch += int(float(job.get("ttsPitch") or 0))
    except Exception:
        pass
    rate += int((speed - 1.0) * 30)
    rate = max(-90, min(90, rate))
    volume = max(-90, min(90, volume))
    pitch = max(-100, min(100, pitch))

    _clear_proxy()
    proxy = _resolve_proxy()

    import asyncio, edge_tts

    async def _synth():
        c = edge_tts.Communicate(
            text, voice,
            rate=_fmt(rate, "%"),
            volume=_fmt(volume, "%"),
            pitch=_fmt(pitch, "Hz"),
            proxy=proxy,
        )
        await c.save(out_path)

    try:
        asyncio.run(_synth())
        ok = os.path.isfile(out_path) and os.path.getsize(out_path) > 0
        if not ok:
            print("[voice-bridge] edge-tts 没生成文件", file=sys.stderr)
        return 0 if ok else 1
    except Exception as e:
        print(f"[voice-bridge] edge-tts 异常: {e}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
