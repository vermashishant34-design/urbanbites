// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ROUTES } from '../../../constants/index.js';
import { PwaBanners } from '../PwaBanners.jsx';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

const PUBLIC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../public');

describe('Urban Bites PWA Manifest, Service Worker & Install Experience', () => {
  it('provides a valid manifest.webmanifest and all required PNG icons', () => {
    const manifestPath = path.join(PUBLIC_DIR, 'manifest.webmanifest');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    expect(manifest.name).toBe('Urban Bites');
    expect(manifest.short_name).toBe('Urban Bites');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.theme_color).toBe('#0F5132');
    expect(manifest.background_color).toBe('#FBF4E8');
    expect(manifest.icons).toHaveLength(4);

    for (const icon of manifest.icons) {
      const iconFile = path.join(PUBLIC_DIR, icon.src.replace(/^\//, ''));
      expect(fs.existsSync(iconFile)).toBe(true);
      expect(fs.statSync(iconFile).size).toBeGreaterThan(100);
    }
  });

  it('configures sw.js to bypass APIs, Socket.IO, Admin/Rider routes, and non-GET requests', () => {
    const swSource = fs.readFileSync(path.join(PUBLIC_DIR, 'sw.js'), 'utf8');
    expect(swSource).toContain("request.method !== 'GET'");
    expect(swSource).toContain("url.pathname.startsWith('/api/')");
    expect(swSource).toContain("url.pathname.startsWith('/socket.io')");
    expect(swSource).toContain("url.pathname.startsWith('/admin')");
    expect(swSource).toContain("url.pathname.startsWith('/rider')");
    expect(swSource).toContain('/offline.html');
    expect(swSource).toContain('SKIP_WAITING');
  });

  it('shows optional Install Urban Bites prompt on beforeinstallprompt and hides on appinstalled', async () => {
    render(
      <MemoryRouter initialEntries={[ROUTES.HOME]}>
        <PwaBanners />
      </MemoryRouter>
    );

    expect(screen.queryByRole('button', { name: /Install Urban Bites/i })).toBeNull();

    const promptMock = vi.fn().mockResolvedValue(undefined);
    const promptEvent = new Event('beforeinstallprompt');
    promptEvent.prompt = promptMock;
    promptEvent.userChoice = Promise.resolve({ outcome: 'accepted' });

    act(() => {
      window.dispatchEvent(promptEvent);
    });

    const installBtn = screen.getByRole('button', { name: /Install Urban Bites/i });
    expect(installBtn).toBeTruthy();

    await act(async () => {
      fireEvent.click(installBtn);
    });
    expect(promptMock).toHaveBeenCalledTimes(1);

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    expect(screen.queryByRole('button', { name: /Install Urban Bites/i })).toBeNull();
  });

  it('suppresses install prompts during active /checkout and displays offline banner when offline', () => {
    render(
      <MemoryRouter initialEntries={[ROUTES.CHECKOUT]}>
        <PwaBanners />
      </MemoryRouter>
    );

    const promptEvent = new Event('beforeinstallprompt');
    promptEvent.prompt = vi.fn();
    promptEvent.userChoice = Promise.resolve({ outcome: 'dismissed' });

    act(() => {
      window.dispatchEvent(promptEvent);
    });
    expect(screen.queryByRole('button', { name: /Install Urban Bites/i })).toBeNull();

    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(screen.getByText(/currently offline/i)).toBeTruthy();
  });
});
