import { describe, expect, it, vi } from 'vitest';
import { createAppStore } from '../../../app/store';
import { STORAGE_KEY } from '../../../shared/config';
import { memoryStorage } from '../../../test/helpers';
import { draftChanged } from '../../feed/model/uiSlice';
import { deserializeSocial, readSnapshot, serializeSocial } from './persistence';
import {
  commentAdded,
  initialSocialState,
  postAdded,
  postLikeToggled,
  postRemoved,
} from './socialSlice';

describe('persistence boundary', () => {
  it('round-trips normalized data and preserves authored posts and comments after reload', () => {
    const storage = memoryStorage();
    const first = createAppStore({ storage });
    const post = postAdded('A persistent post');
    first.dispatch(post);
    first.dispatch(commentAdded(post.payload.id, 'A persistent comment'));
    first.dispatch(postLikeToggled(post.payload.id));
    const reloaded = createAppStore({ storage });
    expect(reloaded.getState().social).toEqual(first.getState().social);
    expect(reloaded.getState().social.comments.ids).toHaveLength(3);
  });

  it('does not resurrect a deleted seed post after reload', () => {
    const storage = memoryStorage();
    const first = createAppStore({ storage });
    first.dispatch(postRemoved('post-1'));
    const reloaded = createAppStore({ storage });
    expect(reloaded.getState().social.posts.entities['post-1']).toBeUndefined();
    expect(reloaded.getState().social.comments.ids).toEqual([]);
  });

  it.each(['broken JSON', '{}', '{"version":99,"posts":[],"comments":[]}', 'null'])(
    'rejects corrupt or incompatible snapshots',
    (raw) => {
      expect(deserializeSocial(raw)).toBeNull();
    },
  );

  it('rejects dangling comments, duplicate IDs and unknown authors', () => {
    const valid = JSON.parse(serializeSocial(initialSocialState));
    expect(
      deserializeSocial(
        JSON.stringify({ ...valid, comments: [{ ...valid.comments[0], postId: 'missing' }] }),
      ),
    ).toBeNull();
    expect(
      deserializeSocial(JSON.stringify({ ...valid, posts: [...valid.posts, valid.posts[0]] })),
    ).toBeNull();
    expect(
      deserializeSocial(
        JSON.stringify({ ...valid, posts: [{ ...valid.posts[0], authorId: 'stranger' }] }),
      ),
    ).toBeNull();
  });

  it('rejects script URLs, invalid dates and duplicate reactions in persisted data', () => {
    const valid = JSON.parse(serializeSocial(initialSocialState));
    for (const changes of [
      { image: 'javascript:alert(1)' },
      { createdAt: 'bad-date' },
      { likedBy: ['john', 'john'] },
    ]) {
      const posts = valid.posts.map((post: object, index: number) =>
        index === 0 ? { ...post, ...changes } : post,
      );
      expect(deserializeSocial(JSON.stringify({ ...valid, posts }))).toBeNull();
    }
  });

  it('reports restoration failure and loads a safe default feed', () => {
    const storage = memoryStorage();
    storage.setItem(STORAGE_KEY, 'broken');
    const result = readSnapshot(storage);
    expect(result.social).toBe(initialSocialState);
    expect(result.error).toContain('could not be restored');
  });

  it('handles a read exception and unavailable storage without crashing', () => {
    expect(readSnapshot(null).error).toContain('unavailable');
    expect(
      readSnapshot({
        getItem: () => {
          throw new Error('Forbidden');
        },
        setItem: vi.fn(),
      }).error,
    ).toContain('unavailable');
  });

  it('retains the live post and warns when the browser quota is exhausted', () => {
    const store = createAppStore({
      storage: {
        getItem: () => null,
        setItem: () => {
          throw new Error('QuotaExceeded');
        },
      },
    });
    store.dispatch(postAdded('Do not lose this live post'));
    expect(store.getState().social.posts.ids).toHaveLength(4);
    expect(store.getState().ui.storageError).toContain('could not be saved');
  });

  it('does not write UI-only changes into persistent storage', () => {
    const setItem = vi.fn();
    const store = createAppStore({ storage: { getItem: () => null, setItem } });
    store.dispatch(draftChanged('A private, unsubmitted draft'));
    expect(setItem).not.toHaveBeenCalled();
    store.dispatch(postAdded('A submitted post'));
    expect(setItem).toHaveBeenCalledTimes(1);
    expect(setItem.mock.calls[0][1]).not.toContain('A private, unsubmitted draft');
  });
});
