#!/bin/bash
# 双击这个文件启动语音服务。启动后不要关闭这个窗口，
# 关掉窗口服务就会停止，App 里的 F5-TTS 音色也就用不了了。
set -e
cd "$(dirname "$0")"

if [ ! -d "venv" ]; then
  echo "❌ 还没有安装，请先双击 setup.command 完成安装。"
  read -p "按回车键关闭..."
  exit 1
fi

echo "===================================="
echo " AAC 沟通板 · F5-TTS 语音服务启动中"
echo "===================================="
echo "第一次启动会自动下载约 1.3GB 的语音模型，请耐心等待。"
echo "看到 \"Application startup complete\" 就说明启动成功了，"
echo "回到 AAC 沟通板网页，设置里就能选 F5-TTS 音色了。"
echo ""
echo "（这个窗口需要一直开着，关掉窗口服务就会停止）"
echo ""

source venv/bin/activate
uvicorn server:app --host 127.0.0.1 --port 8765
