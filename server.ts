import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

// API route for AI-powered regex generation using Gemini
app.post('/api/ai-regex', async (req, res) => {
  const { prompt } = req.body;
  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: 'Parameter prompt diperlukan.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'GEMINI_API_KEY tidak dikonfigurasi.' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Anda adalah pakar Regular Expression (Regex).
Tugas Anda adalah membuat atau menganalisis regex berdasarkan permintaan pengguna berikut:
"${prompt}"

Kembalikan jawaban HANYA dalam format JSON valid (tanpa markdown blok pembungkus seperti \`\`\`json) dengan skema persis seperti ini:
{
  "pattern": "pola_regex_tanpa_garis_miring",
  "flags": "gm",
  "explanation": "Penjelasan mendalam dan jelas dalam bahasa Indonesia mengenai cara kerja pola ini.",
  "sampleData": "Data sampel multi-baris yang mencakup kasus valid dan kasus tidak valid."
}`,
            },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
      },
    });

    const responseText = response.text || '';
    const cleanJson = responseText.replace(/^```json/m, '').replace(/^```/m, '').trim();
    const parsed = JSON.parse(cleanJson);
    return res.json(parsed);
  } catch (err: any) {
    console.error('Gemini API Error:', err);
    return res.status(500).json({ error: err.message || 'Gagal memproses dengan AI' });
  }
});

// In development, hook up Vite dev server middleware
if (process.env.NODE_ENV !== 'production') {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  // In production, serve built static assets
  app.use(express.static(path.resolve(__dirname, 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
  });
}

app.listen(port, () => {
  console.log(`RegexStudio server running on http://localhost:${port}`);
});
