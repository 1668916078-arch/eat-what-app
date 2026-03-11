// ---------------------------------------------------------------------------
// LLM Service — 阿里云 DashScope
//   STT: Qwen2-Audio-Instruct (DashScope 原生多模态 API, base64 音频)
//   Chat: Qwen-Plus (OpenAI 兼容模式)
// ---------------------------------------------------------------------------

import { File as ExpoFile } from 'expo-file-system';

const DASHSCOPE_API_KEY = 'sk-fd0833439d304af0a2c664d8dd87b9b5';
const COMPAT_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1';
const NATIVE_URL = 'https://dashscope.aliyuncs.com/api/v1';

/** Request timeout in milliseconds */
const TIMEOUT_MS = 60_000;

// ---------------------------------------------------------------------------
// Timeout helper
// ---------------------------------------------------------------------------

function fetchWithTimeout(
    url: string,
    options: RequestInit,
    timeoutMs = TIMEOUT_MS,
): Promise<Response> {
    return new Promise((resolve, reject) => {
        const controller = new AbortController();
        const timer = setTimeout(() => {
            controller.abort();
            reject(new Error(`Request timed out after ${timeoutMs}ms`));
        }, timeoutMs);

        fetch(url, { ...options, signal: controller.signal })
            .then((res) => {
                clearTimeout(timer);
                resolve(res);
            })
            .catch((err) => {
                clearTimeout(timer);
                reject(err);
            });
    });
}

// ---------------------------------------------------------------------------
// Helper: ArrayBuffer → base64 (React Native / Hermes compatible)
// ---------------------------------------------------------------------------

function arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    const CHUNK = 0x8000; // 32KB chunks to avoid call stack overflow
    const parts: string[] = [];
    for (let i = 0; i < bytes.length; i += CHUNK) {
        const chunk = bytes.subarray(i, i + CHUNK);
        parts.push(String.fromCharCode(...chunk));
    }
    return btoa(parts.join(''));
}

// ---------------------------------------------------------------------------
// 1. Speech-to-Text  (Qwen2-Audio-Instruct, DashScope 原生多模态 API)
//
//    Qwen2-Audio 不支持 OpenAI 兼容模式，必须用 DashScope 原生协议。
//    音频通过 base64 data URI 内联传递，无需上传到公网。
// ---------------------------------------------------------------------------

export async function transcribeAudio(uri: string): Promise<string> {
    console.log('=== QWEN2-AUDIO STT v1 ===');
    console.log('[LLM] transcribeAudio called with URI:', uri);

    try {
        // 1. 读取音频文件为 base64
        const audioFile = new ExpoFile(uri);
        console.log('[LLM] Reading audio file...');
        const buffer = await audioFile.arrayBuffer();
        console.log('[LLM] Audio file size:', buffer.byteLength, 'bytes');

        const base64Audio = arrayBufferToBase64(buffer);
        const dataUri = `data:audio/mp4;base64,${base64Audio}`;
        console.log('[LLM] Base64 encoded, data URI length:', dataUri.length);

        // 2. 调用 DashScope 原生多模态 API
        const body = JSON.stringify({
            model: 'qwen2-audio-instruct',
            input: {
                messages: [
                    {
                        role: 'user',
                        content: [
                            { audio: dataUri },
                            { text: '请将这段音频精确转录为文字，只输出转录文本内容，不要添加任何其他说明或标点以外的符号。' },
                        ],
                    },
                ],
            },
            parameters: {},
        });

        console.log('[LLM] Sending request to Qwen2-Audio...');
        const res = await fetchWithTimeout(
            `${NATIVE_URL}/services/aigc/multimodal-generation/generation`,
            {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${DASHSCOPE_API_KEY}`,
                    'Content-Type': 'application/json',
                },
                body,
            },
        );

        const responseText = await res.text();
        console.log('[LLM] Qwen2-Audio response status:', res.status);
        console.log('[LLM] Qwen2-Audio response body:', responseText);

        if (!res.ok) {
            throw new Error(`Qwen2-Audio API error ${res.status}: ${responseText}`);
        }

        // DashScope 原生 API 的响应格式
        const data = JSON.parse(responseText) as {
            output: {
                choices: Array<{
                    message: {
                        content: Array<{ text?: string }>;
                    };
                }>;
            };
        };

        const textContent = data.output.choices[0]?.message?.content
            ?.find((c) => c.text)?.text ?? '';
        console.log('[LLM] Transcription result:', textContent);
        return textContent;
    } catch (error) {
        console.error('[LLM] transcribeAudio error:', error);
        throw error;
    }
}

// ---------------------------------------------------------------------------
// 2. Text → Structured JSON  (Qwen-Plus, OpenAI 兼容模式)
// ---------------------------------------------------------------------------

export interface VibeLogResult {
    total_calories_change: number;
    exercise_minutes: number;
    nutrition_status: string;
    macros_grams: {
        protein: number;
        carbs: number;
        fat: number;
    };
    vibe_message: string;
    log_item: {
        icon: string;
        desc: string;
        cal: number;
    };
}

const SYSTEM_PROMPT = `你是一位温暖且专业的减重陪伴助手。用户会用语音告诉你他刚才吃了什么、做了什么运动、或者当前的心情状态。

你的任务：
1. 根据用户的描述，估算热量变化（单位 kcal）：
   - 饮食记录 → 正数（摄入）
   - 运动记录 → 负数（消耗）
   - 如果同时包含饮食和运动，合并计算净值
   - 如果只是情绪记录、没有具体饮食或运动，热量变化为 0
2. 生成一句 20 字以内的正向鼓励语，语气亲切自然。
3. 提取今日额外指标：
   - 本次运动时长（分钟）：如果没有提及，返回 0
   - 当前饮食倾向（极简描述）：如果提到了饮食，给出一个分类（如 "高蛋白", "碳水炸弹", "轻盈素食", "平衡膳食" 等）。如果没提，返回 "未记录"
4. 总结宏量营养素估算 (Macros)：
   - 当用户记录饮食时，估算这顿饭中蛋白质、碳水化合物和脂肪的大致克数
   - 如果没有提到饮食，则这三项返回 0
5. 总结出一个极简的日志项 (log_item)：
   - icon: 只输出一个最相关的 Emoji
   - desc: 5个字以内的极简描述
   - cal: 这次记录对应的热量变化数值（数字，食物为正，运动为负）

你必须严格返回以下 JSON 格式，不要输出任何其他内容：
{
  "total_calories_change": <number>,
  "exercise_minutes": <number>,
  "nutrition_status": "<string>",
  "macros_grams": {
    "protein": <number>,
    "carbs": <number>,
    "fat": <number>
  },
  "vibe_message": "<string, 20字以内>",
  "log_item": {
    "icon": "<string, 1个emoji>",
    "desc": "<string, 5字以内>",
    "cal": <number>
  }
}`;

export async function parseVibeLog(text: string): Promise<VibeLogResult> {
    console.log('[LLM] parseVibeLog called with text:', text);

    const body = JSON.stringify({
        model: 'qwen-plus',
        response_format: { type: 'json_object' },
        messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: text },
        ],
        temperature: 0.6,
        max_tokens: 200,
    });

    console.log('[LLM] Sending request to Qwen-Plus...');
    const res = await fetchWithTimeout(`${COMPAT_URL}/chat/completions`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${DASHSCOPE_API_KEY}`,
            'Content-Type': 'application/json',
        },
        body,
    });

    const responseText = await res.text();
    console.log('[LLM] Qwen response status:', res.status);
    console.log('[LLM] Qwen response body:', responseText);

    if (!res.ok) {
        throw new Error(`Qwen API error ${res.status}: ${responseText}`);
    }

    const data = JSON.parse(responseText) as {
        choices: Array<{ message: { content: string } }>;
    };

    const raw = data.choices[0]?.message?.content ?? '{}';
    const parsed = JSON.parse(raw) as VibeLogResult;
    return parsed;
}
