// 语音合成播报文本
export const speakText = (text: string, rate = 1): Promise<void> => {
    return new Promise((resolve, reject) => {
        if ("speechSynthesis" in window) {
            const synth = window.speechSynthesis;
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = rate;
            
            // 添加播放结束监听
            utterance.onend = () => resolve();
            utterance.onerror = (e) => reject(e);
            
            synth.speak(utterance);
        } else {
            reject(new Error("当前浏览器不支持语音合成功能"));
        }
    });
};

// 播放音频文件
export const playAudioFile = (audioUrl: string) => {
	const audio = new Audio(audioUrl);
	audio.play().catch((error) => {
		console.error("播放音频时出错:", error);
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
