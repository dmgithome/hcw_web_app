
export class TranscodingUtils {
    /**
     * 将ASCII码字符串转换为普通字符串
     * @param input 以空格分隔的ASCII码字符串
     * @return 转换后的字符串
     */
    static asciiToString(input: string | null): string {
        if (!input) {
            return "";
        }

        const asciiStrs = TranscodingUtils.splitByTwoChars(input);
        let result = "";

        for (const str of asciiStrs) {
            const ascii = parseInt(str, 10);
            if (!isNaN(ascii) && ascii >= 0 && ascii <= 127) {
                result += String.fromCharCode(ascii);
            }
        }

        return result;
    }

    /**
     * 将输入字符串按2个字符一组进行分割
     * @param input 要分割的原始字符串
     * @return 分割后的字符串数组
     */
    static splitByTwoChars(input: string | null): string[] {
        if (!input) return [];
        
        const length = input.length;
        if (length === 0) return [];
        
        const groupCount = Math.ceil(length / 2);
        const result = new Array<string>(groupCount);

        for (let i = 0; i < groupCount; i++) {
            const start = i * 2;
            const end = start + 2;
            result[i] = input.substring(start, Math.min(end, length));
        }

        return result;
    }
}