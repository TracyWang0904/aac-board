#!/bin/bash
# 双击这个文件即可完成安装。只需要运行一次。
set -e
cd "$(dirname "$0")"

echo "===================================="
echo " AAC 沟通板 · F5-TTS 语音服务安装"
echo "===================================="
echo ""

if ! command -v python3 &>/dev/null; then
  echo "❌ 没有找到 python3，请先从 https://www.python.org/downloads/ 安装 Python，再重新双击这个文件。"
  read -p "按回车键关闭..."
  exit 1
fi
echo "✅ 已找到 python3：$(python3 --version)"

if ! command -v ffmpeg &>/dev/null; then
  echo "未找到 ffmpeg（语音解码需要），尝试用 Homebrew 安装..."
  if command -v brew &>/dev/null; then
    brew install ffmpeg
  else
    echo "❌ 没有找到 Homebrew，请先从 https://brew.sh 安装 Homebrew，再重新双击这个文件。"
    read -p "按回车键关闭..."
    exit 1
  fi
fi
echo "✅ 已找到 ffmpeg"

if [ ! -d "venv" ]; then
  echo "创建 Python 虚拟环境..."
  python3 -m venv venv
fi

echo "安装依赖（第一次会下载几百 MB，需要几分钟，请耐心等待）..."
source venv/bin/activate
pip install --upgrade pip -q
pip install -r requirements.txt -q

echo ""
echo "✅ 安装完成！"
echo "接下来双击 start.command 启动语音服务（第一次启动会自动下载约 1.3GB 的语音模型，也需要几分钟）。"
echo ""
read -p "按回车键关闭..."
