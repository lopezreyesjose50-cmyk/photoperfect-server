import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' }));

const FAL_KEY = process.env.FAL_KEY;
const PORT = process.env.PORT || 8787;

const MODELS = {
  clean: 'fal-ai/flux/dev/image-to-image',
  impasto: 'fal-ai/flux/dev/image-to-image',
};

app.post('/api/process', async (req, res) => {
  try {
    const { imageBase64, mode } = req.body;
    if (!imageBase64 || !['clean', 'impasto'].includes(mode)) {
      return res.status(400).json({ error: 'Falta imageBase64 o mode válido.' });
    }
    if (!FAL_KEY) {
      return res.status(500).json({ error: 'Falta FAL_KEY en .env' });
    }

    const dataUri = `data:image/jpeg;base64,${imageBase64}`;
    const isClean = mode === 'clean';

    const body = isClean
      ? {
          image_url: dataUri,
          prompt:
            'natural photo enhancement, crisp focus, balanced lighting, clean skin texture, subtle detail recovery, no plastic smoothing',
          strength: 0.25,
        }
      : {
          image_url: dataUri,
          prompt:
            'thick impasto oil and acrylic painting, heavy palette knife strokes, 3D paint texture, rich pigments, preserve original subject and composition',
          strength: 0.65,
        };

    const falRes = await fetch(`https://fal.run/${MODELS[mode]}`, {
      method: 'POST',
      headers: {
        Authorization: `Key ${FAL_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

   
    const data = await falRes.json();
    if (!falRes.ok) {
      console.error('Error de fal.ai:', falRes.status, JSON.stringify(data, null, 2));
      return res.status(falRes.status).json({ error: 'Error de fal.ai', details: data });
    }
    const outputUrl = data?.images?.[0]?.url ?? data?.image?.url;
    if (!outputUrl) {
      return res.status(502).json({ error: 'No vino URL de imagen', details: data });
    }

    return res.json({ outputUrl, mode });
  } catch (err) {
    return res.status(500).json({ error: 'Fallo interno', message: String(err) });
  }
});

app.listen(PORT, () => {
  console.log(`Backend listo en http://localhost:${PORT}`);
});