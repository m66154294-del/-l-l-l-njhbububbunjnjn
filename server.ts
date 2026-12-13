import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, type Content, type Part } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

type SpeedMode = 'instant' | 'fast' | 'deep';

interface IncomingAttachment {
  mimeType: string;
  data: string;
}

interface IncomingMessage {
  role: 'user' | 'model';
  text: string;
  attachments?: IncomingAttachment[];
}

interface ChatStreamBody {
  messages: IncomingMessage[];
  mode?: SpeedMode;
  systemInstruction?: string;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    const err = new Error('GEMINI_API_KEY_MISSING');
    err.name = 'MissingApiKeyError';
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatApiError(err: unknown): { status: number; messageAr: string; messageEn: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (
    raw === 'GEMINI_API_KEY_MISSING' ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    lower.includes('403')
  ) {
    return {
      status: 403,
      messageAr: 'مفتاح API غير مضبوط أو غير صالح. يرجى التحقق من المفتاح في لوحة Settings > Secrets.',
      messageEn: 'API key is missing or invalid. Please check your key in the Settings > Secrets panel.',
    };
  }

  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      messageAr: 'تم تجاوز حد الطلبات مؤقتاً. انتظر بضع ثوانٍ وحاول مرة أخرى.',
      messageEn: 'Rate limit or quota reached temporarily. Please wait a few seconds and try again.',
    };
  }

  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      messageAr: 'النموذج المطلوب غير متاح حالياً. جرب التبديل إلى الوضع السريع.',
      messageEn: 'The requested model is currently unavailable. Try switching to Fast mode.',
    };
  }

  return {
    status: 500,
    messageAr: `تعذر إتمام الرد: ${raw}`,
    messageEn: `Failed to generate response: ${raw}`,
  };
}

const DEFAULT_SYSTEM_INSTRUCTION = `You are Hewar (حوار), a fast, clear, and highly capable conversational AI assistant.
- Reply in the exact language and script the user uses (Arabic when addressed in Arabic, English when addressed in English, or match their dialect/style naturally).
- Be direct, well-structured, and accurate. Avoid filler phrases.
- Format code in fenced Markdown blocks with the explicit language tag (e.g., \`\`\`ts, \`\`\`python, \`\`\`bash).
- Use clean Markdown headings, bullet lists, and tables when helpful.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      configured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
    });
  });

  app.post('/api/chat/stream', async (req: Request, res: Response) => {
    const body = (req.body || {}) as ChatStreamBody;
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const mode: SpeedMode =
      body.mode === 'instant' || body.mode === 'deep' || body.mode === 'fast'
        ? body.mode
        : 'fast';

    if (messages.length === 0) {
      res.status(400).json({ error: 'Messages array is required.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const abortController = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    });

    const sendEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded && !abortController.signal.aborted) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const ai = getAiClient();

      const contents: Content[] = messages
        .filter((m) => (m.text && m.text.trim().length > 0) || (m.attachments && m.attachments.length > 0))
        .map((m) => {
          const parts: Part[] = [];
          if (Array.isArray(m.attachments)) {
            for (const att of m.attachments) {
              if (att?.mimeType && att?.data) {
                parts.push({
                  inlineData: {
                    mimeType: att.mimeType,
                    data: att.data,
                  },
                });
              }
            }
          }
          if (m.text && m.text.trim().length > 0) {
            parts.push({ text: m.text });
          }
          return {
            role: m.role === 'model' ? 'model' : 'user',
            parts,
          };
        });

      const customInstruction =
        typeof body.systemInstruction === 'string' && body.systemInstruction.trim().length > 0
          ? `\n\nUser preferences:\n${body.systemInstruction.trim()}`
          : '';

      const model =
        mode === 'instant' ? 'gemini-3.5-flash-lite' : 'gemini-4-hydrogen';

      const config: {
        systemInstruction: string;
        abortSignal: AbortSignal;
        thinkingConfig?: { thinkingLevel: ThinkingLevel };
      } = {
        systemInstruction: `${DEFAULT_SYSTEM_INSTRUCTION}${customInstruction}`,
        abortSignal: abortController.signal,
      };

      if (mode === 'fast') {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      } else if (mode === 'deep') {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
      }

      const stream = await ai.models.generateContentStream({
        model,
        contents,
        config,
      });

      for await (const chunk of stream) {
        if (abortController.signal.aborted) {
          break;
        }
        const chunkText = chunk.text;
        if (chunkText) {
          sendEvent({ text: chunkText });
        }
      }

      if (!abortController.signal.aborted) {
        sendEvent({ done: true });
      }
    } catch (err: unknown) {
      if (!abortController.signal.aborted) {
        const formatted = formatApiError(err);
        sendEvent({
          error: formatted.messageAr,
          errorEn: formatted.messageEn,
          status: formatted.status,
        });
      }
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
