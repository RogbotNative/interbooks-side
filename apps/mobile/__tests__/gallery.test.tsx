import { renderRouter, screen } from 'expo-router/testing-library';
import GalleryScreen from '../app/gallery';
import Home from '../app/index';

const routes = { index: Home, gallery: GalleryScreen };
const globals = globalThis as { __DEV__?: boolean };

describe('UI gallery route (mobile)', () => {
  afterEach(() => {
    globals.__DEV__ = true;
  });

  it('opens in development builds', async () => {
    await renderRouter(routes, { initialUrl: '/gallery' });

    expect(screen).toHavePathname('/gallery');
    expect(screen.getByRole('header', { name: 'InterBooks Café UI gallery' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Get started' })).toBeOnTheScreen();
  });

  it('is not reachable in production builds: it redirects home (negative case)', async () => {
    globals.__DEV__ = false;

    await renderRouter(routes, { initialUrl: '/gallery' });

    expect(screen).toHavePathname('/');
    expect(screen.queryByText('InterBooks Café UI gallery')).toBeNull();
    expect(screen.getByRole('header', { name: 'InterBooks Café' })).toBeOnTheScreen();
  });
});
