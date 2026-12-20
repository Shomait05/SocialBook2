import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAppStore } from '../../../app/store';
import { MAX_IMAGE_BYTES } from '../../../shared/config';
import { attachImage, copyPost } from './commands';

afterEach(() => vi.unstubAllGlobals());

describe('image attachment boundary', () => {
  it('reads an image into a serializable URL and clears the loading state', async () => {
    vi.stubGlobal(
      'Image',
      class {
        naturalWidth = 1;
        onload: (() => void) | null = null;
        set src(_value: string) {
          queueMicrotask(() => this.onload?.());
        }
      },
    );
    const store = createAppStore({ storage: null });
    const promise = store.dispatch(
      attachImage(new File(['image pixels'], 'photo.png', { type: 'image/png' })),
    );
    expect(store.getState().ui.draft.imageLoading).toBe(true);
    await promise;
    expect(store.getState().ui.draft.image).toMatch(/^data:image\/png;base64,/);
    expect(store.getState().ui.draft.imageLoading).toBe(false);
    expect(store.getState().ui.draft.error).toBe('');
  });

  it('rejects unsupported, empty and oversized files without reading them', async () => {
    const store = createAppStore({ storage: null });
    const files = [
      new File(['<svg/>'], 'photo.svg', { type: 'image/svg+xml' }),
      new File([], 'empty.jpg', { type: 'image/jpeg' }),
      new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], 'big.png', { type: 'image/png' }),
    ];
    for (const file of files) {
      await store.dispatch(attachImage(file));
      expect(store.getState().ui.draft.image).toBeNull();
      expect(store.getState().ui.draft.imageLoading).toBe(false);
      expect(store.getState().ui.draft.error).toContain('up to 2 MB');
    }
  });

  it('reports an image decode failure', async () => {
    vi.stubGlobal(
      'Image',
      class {
        onerror: (() => void) | null = null;
        set src(_value: string) {
          queueMicrotask(() => this.onerror?.());
        }
      },
    );
    const store = createAppStore({ storage: null });
    await store.dispatch(
      attachImage(new File(['not real pixels'], 'fake.jpg', { type: 'image/jpeg' })),
    );
    expect(store.getState().ui.draft.image).toBeNull();
    expect(store.getState().ui.draft.error).toContain('could not be opened');
  });
});

describe('copy post action', () => {
  it('copies a post with its author and link', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const store = createAppStore({ storage: null });
    await store.dispatch(copyPost('post-1'));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('John Nicholson:'));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('#post-post-1'));
    expect(store.getState().ui.toast).toContain('copied');
  });

  it('handles a denied clipboard permission without crashing', async () => {
    vi.stubGlobal('navigator', {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('Denied')) },
    });
    const store = createAppStore({ storage: null });
    await store.dispatch(copyPost('post-1'));
    expect(store.getState().ui.toast).toContain('unavailable');
  });
});
