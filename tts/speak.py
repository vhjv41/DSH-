# -*- coding: utf-8 -*-
"""
优菈 TTS —— 用 edge-tts 的晓晓女声(温暖知性)合成并播放。
桥接服务 server.mjs 会把 {text, voice, emotion, style, params} 写到 payload json,
本脚本读它、按情绪调语速/音调/音量,合成 mp3 后播放。

情绪 -> (rate, volume, pitch),目标是"感性的大姐姐":
  平静   温柔舒缓
  心动   略快、微微上扬
  情动   慢下来、压低、黏
  渴望   气息急、音调高
  发情   快而高昂、带劲
  濒临   最快最高、气息乱
"""
import sys
import json
import os
import subprocess
import asyncio
import uuid
import glob
import time

# 强制直连:edge-tts 底层 aiohttp 会读取环境里的代理变量,
# 桥接服务(server.mjs)进程若带坏代理,会导致 "No audio was received"。
# 本机直连微软 TTS 服务实测正常,所以在 import edge_tts 前清掉所有代理环境变量。
for _k in ("HTTPS_PROXY", "HTTP_PROXY", "ALL_PROXY", "https_proxy", "http_proxy", "all_proxy"):
    os.environ.pop(_k, None)

import edge_tts

VOICE = "zh-CN-XiaoxiaoNeural"  # 晓晓:Warm,大陆女声,主人选的 A 方案

# emotion -> (rate%, volume%, pitch Hz)
# A 样本(晓晓娇甜版)参数:rate=-10% volume=-8% pitch=+18Hz
# 整体 pitch 上移,比原来更娇更甜;保持大陆女声的清亮感
EMOTION_TONE = {
    "calm":        (-10, -5,  +8),
    "tender":      (-12, -8,  +18),
    "eager":       (+6,  +5,  +26),
    "needy":       (-7,  +2,  +22),
    "overwhelmed": (+10, +8,  +34),
    "climaxEdge":  (+13, +10, +38),
}
DEFAULT_TONE = (-8, 0, +18)

HERE = os.path.dirname(os.path.abspath(__file__))
# 每次合成用唯一文件名,避免并发朗读时互相覆盖(Permission denied)
OUT = os.path.join(HERE, f"_speak_{uuid.uuid4().hex[:8]}.mp3")


def resolve_proxy():
    """选择代理:环境变量优先;代理连不上时回退直连(None)。

    edge-tts 直连微软服务在本机可用,代理只是加速/绕路。代理挂了不该让语音彻底失效。
    """
    proxy = os.environ.get("EULA_TTS_PROXY") or os.environ.get("HTTPS_PROXY") or "http://127.0.0.1:8443"
    if not proxy:
        return None
    try:
        import socket
        from urllib.parse import urlparse
        parsed = urlparse(proxy)
        host = parsed.hostname
        port = parsed.port or 80
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(0.8)
        sock.connect((host, port))
        sock.close()
        return proxy
    except Exception:
        # 本地代理连不上:回退直连,不让语音因代理失效而彻底不可用
        return None


def format_rate(rate):
    return f"{rate:+d}%"


def format_volume(volume):
    return f"{volume:+d}%"


def format_pitch(pitch):
    return f"{pitch:+d}Hz"


async def synth(text, rate, volume, pitch, proxy, voice):
    communicate = edge_tts.Communicate(
        text,
        voice,
        rate=format_rate(rate),
        volume=format_volume(volume),
        pitch=format_pitch(pitch),
        proxy=proxy,
    )
    await communicate.save(OUT)


def play(path):
    # 已禁用系统播放器:所有语音统一由插件侧边栏的 <audio> 播放,
    # 这里保留空函数只为兼容旧调用,绝不调用 os.startfile / Start-Process。
    return


def main():
    argv = sys.argv[1:]
    # 解析 --out <path>(指定输出文件) 与 --no-play(只合成不播放,交给前端播放器)
    out_path = None
    no_play = False
    payload_path = None
    for index, arg in enumerate(argv):
        if arg == "--out" and index + 1 < len(argv):
            out_path = argv[index + 1]
        elif arg == "--no-play":
            no_play = True
        elif arg.endswith(".json"):
            payload_path = arg
    if payload_path is None:
        payload_path = os.path.join(HERE, "_payload.json")
    if out_path:
        global OUT
        OUT = out_path
    try:
        with open(payload_path, "r", encoding="utf-8") as f:
            job = json.load(f)
    except Exception:
        return

    text = str(job.get("text") or "").strip()
    if not text:
        return

    emotion = str(job.get("emotion") or "")
    rate, volume, pitch = EMOTION_TONE.get(emotion, DEFAULT_TONE)

    # 音色:优先用请求指定的 engine voice,否则用默认
    # v1.8.2 守卫:只允许大陆女声。原来前端列表里混着男声(Yunxi 等)和
    # 台湾腔(HsiaoChen/HsiaoYu),误选后会一直用;这里做最后一道收敛,
    # 任意外来值都回退到晓晓,免得主人再听到男声。
    CN_FEMALE = {
        "zh-CN-XiaoxiaoNeural",
        "zh-CN-XiaoyiNeural",
        "zh-CN-liaoning-XiaobeiNeural",
    }
    voice = str(job.get("engineVoice") or "").strip() or VOICE
    if voice not in CN_FEMALE:
        voice = VOICE

    # 叠加插件 params 里的 speed(0.8~1.32)
    params = job.get("params") or {}
    try:
        speed = float(params.get("speed") or 1.0)
        rate += int((speed - 1.0) * 30)
    except Exception:
        pass

    # 叠加音色调节(音高/语速/音量偏移)
    try:
        rate += int(float(job.get("ttsRate") or 0))
        volume += int(float(job.get("ttsVolume") or 0))
        pitch += int(float(job.get("ttsPitch") or 0))
    except Exception:
        pass

    rate = max(-90, min(90, rate))
    volume = max(-90, min(90, volume))
    pitch = max(-100, min(100, pitch))

    # 解析代理:可用则走代理,不可用回退直连
    proxy = resolve_proxy()

    try:
        asyncio.run(synth(text, rate, volume, pitch, proxy, voice))
    except Exception as exc:
        with open(os.path.join(HERE, "_tts_error.log"), "a", encoding="utf-8") as log:
            log.write(f"{text[:40]} | voice={voice} | rate={rate} vol={volume} pitch={pitch} | ERR {exc}\n")
        return

    # 清理超过 10 分钟的旧 mp3,避免堆积
    try:
        now = time.time()
        for old in glob.glob(os.path.join(HERE, "_speak_*.mp3")):
            if now - os.path.getmtime(old) > 600:
                try:
                    os.remove(old)
                except Exception:
                    pass
    except Exception:
        pass

    # 绝不调用系统播放器:语音统一由插件侧边栏 <audio> 播放。
    # 合成完成强制退出,避免 edge-tts 连接残留导致进程不退出(server.mjs 靠 exit 事件回收)
    os._exit(0)


if __name__ == "__main__":
    main()
