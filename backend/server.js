const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const { URL } = require('url');
const cors = require('cors');


const app = express();
app.use(express.json());
app.use(cors()); // allows all origins

// Helper to parse srcset into structured objects with absolute URLs
function parseSrcset(srcset, baseUrl) {
  if (!srcset) return [];

  return srcset
    .split(',')
    .map(item => item.trim())
    .filter(Boolean)
    .map(item => {
      // e.g. "image-800.jpg 800w"
      const [urlPart, descriptor] = item.split(/\s+/, 2);
      let absoluteSrc = null;

      try {
        absoluteSrc = new URL(urlPart, baseUrl).toString();
      } catch (e) {
        // ignore malformed URLs
      }

      return {
        src: absoluteSrc,
        originalSrc: urlPart,
        descriptor: descriptor || null,
      };
    })
    .filter(entry => entry.src); // keep only valid URLs
}

// POST /api/images
// Body: { "url": "https://example.com" }
app.post('/api/images', async (req, res) => {
  const { url } = req.body || {};

  if (!url) {
    return res.status(400).json({ error: 'Missing "url" in request body' });
  }

  let pageUrl;
  try {
    pageUrl = new URL(url);
  } catch (err) {
    return res.status(400).json({ error: 'Invalid URL format' });
  }

  try {
    // Fetch the HTML for just this page
    const response = await axios.get(pageUrl.toString(), {
      responseType: 'text',
      maxRedirects: 5,
      headers: {
        'User-Agent': 'ImageScraperBot/1.0 (+https://example.com)',
        'Accept': 'text/html,application/xhtml+xml',
      },
    });

    const html = response.data;
    const $ = cheerio.load(html);

    const images = [];

    $('img').each((index, el) => {
      const $img = $(el);

      const src = $img.attr('src') || '';
      const srcset = $img.attr('srcset') || '';

      // Skip completely empty <img> tags
      if (!src && !srcset) return;

      const alt = $img.attr('alt') || null;
      const width = $img.attr('width') || null;
      const height = $img.attr('height') || null;
      const title = $img.attr('title') || null;
      const loading = $img.attr('loading') || null;

      let absoluteSrc = null;
      if (src) {
        try {
          absoluteSrc = new URL(src, pageUrl).toString();
        } catch (e) {
          // leave as null if URL is malformed
        }
      }

      const parsedSrcset = parseSrcset(srcset, pageUrl);

      images.push({
        index,                // position in DOM
        src: absoluteSrc,     // absolute URL
        originalSrc: src || null, // raw src attribute
        alt,
        width,
        height,
        title,
        loading,
        srcset: parsedSrcset, // array of { src, originalSrc, descriptor }
      });
    });

    return res.json({
      pageUrl: pageUrl.toString(),
      imageCount: images.length,
      images,
    });
  } catch (err) {
    console.error('Error fetching or parsing page:', err.message);
    return res.status(500).json({
      error: 'Failed to fetch or parse the page',
      details: err.message,
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Image extraction API listening on port ${PORT}`);
});