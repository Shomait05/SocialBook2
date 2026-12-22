import { createEntityAdapter, createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';
import {
  COMMENT_MAX_LENGTH,
  MAX_COMMENTS,
  MAX_POSTS,
  POST_MAX_LENGTH,
} from '../../../shared/config';
import { seedComments, seedPosts } from './seed';
import type { Comment, Post } from './types';

export const postsAdapter = createEntityAdapter<Post>({
  sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id),
});
export const commentsAdapter = createEntityAdapter<Comment>({
  sortComparer: (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
});

export const initialSocialState = {
  posts: postsAdapter.setAll(postsAdapter.getInitialState(), seedPosts),
  comments: commentsAdapter.setAll(commentsAdapter.getInitialState(), seedComments),
};
export type SocialState = typeof initialSocialState;

function validText(text: string, limit: number) {
  return text.trim().length > 0 && text.trim().length <= limit;
}

const socialSlice = createSlice({
  name: 'social',
  initialState: initialSocialState,
  reducers: {
    postAdded: {
      prepare(text: string) {
        return {
          payload: { id: nanoid(), text: text.trim(), createdAt: new Date().toISOString() },
        };
      },
      reducer(state, { payload }: PayloadAction<Post>) {
        if (!validText(payload.text, POST_MAX_LENGTH) || state.posts.ids.length >= MAX_POSTS)
          return;
        postsAdapter.addOne(state.posts, { ...payload, text: payload.text.trim() });
      },
    },
    postEdited(state, { payload }: PayloadAction<{ id: string; text: string }>) {
      if (!state.posts.entities[payload.id] || !validText(payload.text, POST_MAX_LENGTH)) return;
      postsAdapter.updateOne(state.posts, {
        id: payload.id,
        changes: { text: payload.text.trim() },
      });
    },
    postRemoved(state, { payload: id }: PayloadAction<string>) {
      if (!state.posts.entities[id]) return;
      postsAdapter.removeOne(state.posts, id);
      // One domain event preserves the post/comment relationship atomically.
      commentsAdapter.removeMany(
        state.comments,
        state.comments.ids.filter((commentId) => state.comments.entities[commentId].postId === id),
      );
    },
    commentAdded: {
      prepare(postId: string, text: string) {
        return {
          payload: { id: nanoid(), postId, text: text.trim(), createdAt: new Date().toISOString() },
        };
      },
      reducer(state, { payload }: PayloadAction<Comment>) {
        if (
          !state.posts.entities[payload.postId] ||
          !validText(payload.text, COMMENT_MAX_LENGTH) ||
          state.comments.ids.length >= MAX_COMMENTS
        )
          return;
        commentsAdapter.addOne(state.comments, { ...payload, text: payload.text.trim() });
      },
    },
    commentRemoved(state, { payload: id }: PayloadAction<string>) {
      commentsAdapter.removeOne(state.comments, id);
    },
  },
});

export const { postAdded, postEdited, postRemoved, commentAdded, commentRemoved } =
  socialSlice.actions;
export default socialSlice.reducer;
