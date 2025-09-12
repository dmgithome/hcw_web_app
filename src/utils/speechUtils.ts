// 新增环境检测方法
const isAndroidApp = () => {
  return navigator.userAgent.includes('HV_Cabinet_Android_WebView');
};

// 改造后的语音合成方法
export const speakText = (text: string, rate = 1): Promise<void> => {
  return new Promise((resolve, reject) => {
    // 安卓APP环境使用原生TTS
    if (isAndroidApp()) {
      try {
        // 调用安卓原生接口
        (window as any).AndroidInterface.speak(text, rate);
        resolve();
      } catch (e) {
        reject(new Error('安卓原生TTS调用失败'));
      }
    }
    // 浏览器环境使用Web Speech API
    else if ('speechSynthesis' in window) {
      const synth = window.speechSynthesis;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = rate;

      // 处理移动端自动播放限制
      if (/Android|webOS/i.test(navigator.userAgent)) {
        document.addEventListener(
          'click',
          function handler() {
            synth.speak(utterance);
            document.removeEventListener('click', handler);
          },
          { once: true }
        );
      } else {
        synth.speak(utterance);
      }

      utterance.onend = () => resolve();
      utterance.onerror = e => reject(e);
    } else {
      // 备用方案：调用第三方TTS服务生成音频
      generateTTSAudio(text).then(playAudioFile).then(resolve).catch(reject);
    }
  });
};

// 新增TTS音频生成方法（需要配置后端服务）
const generateTTSAudio = async (text: string): Promise<string> => {
  const response = await fetch('/api/tts', {
    method: 'POST',
    body: JSON.stringify({ text }),
    headers: { 'Content-Type': 'application/json' }
  });
  const { audioUrl } = await response.json();
  return audioUrl;
};

// 播放音频文件
export const playAudioFile = (audioUrl: string) => {
  const audio = new Audio(audioUrl);
  audio.play().catch(error => {
    console.error('播放音频时出错:', error);
  });
};

/** 使用例子
 * import { speakText, playAudioFile } from '@/utils/speechUtils';
const speakHello = () => {
  speakText('你好，欢迎使用本系统');
};

const playAudio = () => {
  // 替换为实际的音频文件路径
  playAudioFile('/path/to/your/audio/file.mp3'); 
};
 */
