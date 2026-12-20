import { describe, expect, it } from 'vitest';
import { createAppStore } from '../../../app/store';
import { COMMENT_MAX_LENGTH, POST_MAX_LENGTH } from '../../../shared/config';
import {
  commentAdded,
  commentLikeToggled,
  commentRemoved,
  initialSocialState,
  postAdded,
  postEdited,
  postLikeToggled,
  postRemoved,
  postSaveToggled,
} from './socialSlice';
import {
  commentDraftChanged,
  draftChanged,
  draftImageRequested,
  draftImageResolved,
  draftImageRemoved,
  queryChanged,
  sortChanged,
  viewChanged,
} from '../../feed/model/uiSlice';
import { publishComment, publishPost } from './commands';
import { selectVisiblePostIds } from './selectors';

const makeStore = () => createAppStore({ storage: null, social: initialSocialState });

describe('social domain', () => {
  it('creates a normalized post with trimmed text, a unique ID and the current author', () => {
    const store = makeStore();
    const action = postAdded('  A new post  ');
    store.dispatch(action);
    const post = store.getState().social.posts.entities[action.payload.id];
    expect(post).toMatchObject({
      text: 'A new post',
      authorId: 'john',
      baseLikes: 0,
      likedBy: [],
      savedBy: [],
    });
    expect(store.getState().social.posts.ids[0]).toBe(action.payload.id);
    expect(post.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(postAdded('Another').payload.id).not.toBe(action.payload.id);
  });

  it.each(['', '   ', '\n\t', 'a'.repeat(POST_MAX_LENGTH + 1)])(
    'rejects invalid post text',
    (text) => {
      const store = makeStore();
      const previous = store.getState().social;
      store.dispatch(postAdded(text));
      expect(store.getState().social).toBe(previous);
    },
  );

  it('accepts the maximum post length', () => {
    const store = makeStore();
    store.dispatch(postAdded('a'.repeat(POST_MAX_LENGTH)));
    expect(store.getState().social.posts.ids).toHaveLength(4);
  });

  it('rejects executable and unsupported image URLs', () => {
    const store = makeStore();
    store.dispatch(postAdded('Test', 'javascript:alert(1)'));
    store.dispatch(postAdded('Test', 'data:image/svg+xml;base64,PHN2Zz4='));
    expect(store.getState().social.posts.ids).toHaveLength(3);
  });

  it('edits an owned post without changing its ID, date or comments', () => {
    const store = makeStore();
    const before = store.getState().social.posts.entities['post-1'];
    store.dispatch(postEdited('post-1', '  Updated  '));
    const after = store.getState().social.posts.entities['post-1'];
    expect(after.text).toBe('Updated');
    expect(after.createdAt).toBe(before.createdAt);
    expect(after.updatedAt).toBeTruthy();
    expect(store.getState().social.comments.ids).toHaveLength(2);
  });

  it('does not edit or remove another author’s posts', () => {
    const store = makeStore();
    const previous = store.getState().social;
    store.dispatch(postEdited('post-2', 'Wrong'));
    store.dispatch(postRemoved('post-2'));
    expect(store.getState().social).toBe(previous);
  });

  it('atomically removes the owned post and its comments', () => {
    const store = makeStore();
    store.dispatch(commentAdded('post-2', 'Keep this'));
    store.dispatch(postRemoved('post-1'));
    expect(store.getState().social.posts.entities['post-1']).toBeUndefined();
    expect(Object.values(store.getState().social.comments.entities)).toEqual([
      expect.objectContaining({ postId: 'post-2', text: 'Keep this' }),
    ]);
  });

  it('toggles a user’s like without duplicating it or changing other likes', () => {
    const store = makeStore();
    store.dispatch(postLikeToggled('post-1'));
    expect(store.getState().social.posts.entities['post-1'].likedBy).toEqual([
      'alison',
      'sarah',
      'john',
    ]);
    store.dispatch(postLikeToggled('post-1'));
    expect(store.getState().social.posts.entities['post-1'].likedBy).toEqual(['alison', 'sarah']);
  });

  it('toggles bookmarks and handles unknown IDs safely', () => {
    const store = makeStore();
    store.dispatch(postSaveToggled('post-2'));
    expect(store.getState().social.posts.entities['post-2'].savedBy).toEqual(['john']);
    store.dispatch(postSaveToggled('post-2'));
    store.dispatch(postRemoved('missing'));
    store.dispatch(postLikeToggled('missing'));
    expect(store.getState().social.posts.entities['post-2'].savedBy).toEqual([]);
  });

  it('adds and deletes an owned comment with trimmed text', () => {
    const store = makeStore();
    const action = commentAdded('post-1', '  My comment  ');
    store.dispatch(action);
    expect(store.getState().social.comments.entities[action.payload.id]).toMatchObject({
      postId: 'post-1',
      authorId: 'john',
      text: 'My comment',
    });
    store.dispatch(commentRemoved(action.payload.id));
    expect(store.getState().social.comments.entities[action.payload.id]).toBeUndefined();
  });

  it('rejects blank, oversized and orphan comments', () => {
    const store = makeStore();
    store.dispatch(commentAdded('post-1', '  '));
    store.dispatch(commentAdded('post-1', 'a'.repeat(COMMENT_MAX_LENGTH + 1)));
    store.dispatch(commentAdded('missing', 'Orphan'));
    expect(store.getState().social.comments.ids).toHaveLength(2);
  });

  it('preserves other users’ comments and toggles comment likes', () => {
    const store = makeStore();
    store.dispatch(commentRemoved('comment-1'));
    expect(store.getState().social.comments.entities['comment-1']).toBeTruthy();
    store.dispatch(commentLikeToggled('comment-1'));
    expect(store.getState().social.comments.entities['comment-1'].likedBy).toEqual(['john']);
    store.dispatch(commentLikeToggled('comment-1'));
    expect(store.getState().social.comments.entities['comment-1'].likedBy).toEqual([]);
  });

  it('does not mutate the seed state or a previous state snapshot', () => {
    const store = makeStore();
    const before = store.getState().social;
    store.dispatch(postLikeToggled('post-1'));
    expect(before.posts.entities['post-1'].likedBy).toEqual(['alison', 'sarah']);
    expect(initialSocialState.posts.entities['post-1'].likedBy).toEqual(['alison', 'sarah']);
  });
});

describe('commands and UI state', () => {
  it('publishes the draft, clears a stale search and restores chronological feed order', () => {
    const store = makeStore();
    store.dispatch(draftChanged('Hello from the composer'));
    store.dispatch(queryChanged('will not match'));
    store.dispatch(viewChanged('saved'));
    store.dispatch(sortChanged('oldest'));
    expect(store.dispatch(publishPost())).toBe(true);
    expect(store.getState().ui).toMatchObject({
      view: 'all',
      query: '',
      sort: 'newest',
      draft: { text: '' },
    });
    expect(store.getState().social.posts.ids).toHaveLength(4);
  });

  it('does not clear an invalid draft or publish while an image is loading', () => {
    const store = makeStore();
    store.dispatch(draftChanged('   '));
    expect(store.dispatch(publishPost())).toBe(false);
    expect(store.getState().ui.draft.error).toBeTruthy();
    store.dispatch(draftChanged('Text'));
    store.dispatch(draftImageRequested('request'));
    expect(store.dispatch(publishPost())).toBe(false);
    expect(store.getState().ui.draft.text).toBe('Text');
  });

  it('publishes comments through actions and clears only the submitted draft', () => {
    const store = makeStore();
    store.dispatch(commentDraftChanged({ postId: 'post-1', text: 'A comment' }));
    store.dispatch(commentDraftChanged({ postId: 'post-2', text: 'Still typing' }));
    expect(store.dispatch(publishComment('post-1'))).toBe(true);
    expect(store.getState().ui.comments['post-1'].text).toBe('');
    expect(store.getState().ui.comments['post-2'].text).toBe('Still typing');
    expect(store.dispatch(publishComment('missing'))).toBe(false);
  });

  it('ignores stale image completions and removed attachments', () => {
    const store = makeStore();
    store.dispatch(draftImageRequested('old'));
    store.dispatch(draftImageRequested('new'));
    store.dispatch(draftImageResolved({ requestId: 'old', image: 'data:image/png;base64,AAAA' }));
    expect(store.getState().ui.draft.image).toBeNull();
    expect(store.getState().ui.draft.imageLoading).toBe(true);
    store.dispatch(draftImageRemoved());
    store.dispatch(draftImageResolved({ requestId: 'new', image: 'data:image/png;base64,AAAA' }));
    expect(store.getState().ui.draft.image).toBeNull();
  });
});

describe('feed selectors', () => {
  it('combines case-insensitive author search, saved filter and chronological sorting', () => {
    const store = makeStore();
    store.dispatch(postSaveToggled('post-1'));
    store.dispatch(viewChanged('saved'));
    store.dispatch(queryChanged('JOHN'));
    expect(selectVisiblePostIds(store.getState())).toEqual(['post-1']);
    store.dispatch(queryChanged('No match'));
    expect(selectVisiblePostIds(store.getState())).toEqual([]);
    store.dispatch(viewChanged('all'));
    store.dispatch(queryChanged(''));
    store.dispatch(sortChanged('oldest'));
    expect(selectVisiblePostIds(store.getState())).toEqual(['post-3', 'post-2', 'post-1']);
  });

  it('selects only the current user’s posts and memoizes unchanged results', () => {
    const store = makeStore();
    store.dispatch(viewChanged('mine'));
    const result = selectVisiblePostIds(store.getState());
    expect(result).toEqual(['post-1']);
    store.dispatch(draftChanged('UI-only change'));
    expect(selectVisiblePostIds(store.getState())).toBe(result);
  });
});
