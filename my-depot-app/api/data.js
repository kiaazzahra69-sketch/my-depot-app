import { Redis } from '@upstash/redis';

// Mendukung Upstash Redis bawaan Vercel Marketplace maupun format Vercel KV lama
function getRedisClient() {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    return new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
  }
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    return new Redis({
      url: process.env.KV_REST_API_URL,
      token: process.env.KV_REST_API_TOKEN,
    });
  }
  return null;
}

export default async function handler(req, res) {
  // Setup CORS Headers
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const redis = getRedisClient();
  if (!redis) {
    return res.status(500).json({ 
      error: 'Storage belum terhubung! Silakan hubungkan Upstash Redis di tab Storage Vercel dashboard.' 
    });
  }

  const STORAGE_KEY = 'DepotDomain_Data_v2';
  const SETTINGS_KEY = 'DepotDomain_Settings_v1';

  try {
    // GET: Mengambil data dan setting web
    if (req.method === 'GET') {
      const dataList = (await redis.get(STORAGE_KEY)) || [];
      const settings = (await redis.get(SETTINGS_KEY)) || null;
      return res.status(200).json({ dataList, settings });
    }

    // POST: Menyimpan data baru/update dari paneldepot.html
    if (req.method === 'POST') {
      const { action, payload } = req.body || {};

      if (action === 'save_data') {
        await redis.set(STORAGE_KEY, payload);
        return res.status(200).json({ success: true, message: 'Data direktori berhasil disimpan ke cloud' });
      }

      if (action === 'save_settings') {
        await redis.set(SETTINGS_KEY, payload);
        return res.status(200).json({ success: true, message: 'Pengaturan web berhasil disimpan ke cloud' });
      }

      return res.status(400).json({ error: 'Aksi tidak valid' });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
}