import { describe, expect, it } from 'vitest';
import request from 'supertest';

import { app } from '../../src/app.js';
import {
  heroSlides,
  categories,
  popularDishes,
  testimonials,
} from '../../../frontend/src/features/home/data/homeContent.js';

describe('GET /api/ide/v1/text_to_image', () => {
  const urls = [
    ...heroSlides.map((s) => ({ label: `hero:${s.id}`, url: s.image })),
    ...categories.map((c) => ({ label: `category:${c.id}`, url: c.image })),
    ...popularDishes.map((d) => ({ label: `dish:${d.id}`, url: d.image })),
    ...testimonials.map((t) => ({ label: `testimonial:${t.id}`, url: t.image })),
    {
      label: 'promo-banner',
      url: '/api/ide/v1/text_to_image?prompt=wood%20fired%20pepperoni%20margherita%20pizza%20with%20basil%20leaves%20and%20cherry%20tomatoes%2C%20warm%20dramatic%20lighting%2C%20dark%20background%2C%20cinematic%20food%20photography&image_size=landscape_16_9',
    },
  ];

  it.each(urls)('serves allow-listed JPEG with cache headers for $label', async ({ url }) => {
    const res = await request(app).get(url);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/^image\/jpeg/);
    expect(res.headers['cache-control']).toContain('public');
    expect(res.body.length).toBeGreaterThan(10_000);
  });

  it('serves a neutral SVG placeholder for unknown keys or traversal attempts', async () => {
    const res = await request(app).get('/api/ide/v1/text_to_image?key=../../etc/passwd');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/^image\/svg\+xml/);
    const bodyText = Buffer.isBuffer(res.body) ? res.body.toString('utf8') : res.text;
    expect(bodyText).toContain('<svg');
  });
});
