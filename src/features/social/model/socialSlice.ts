import { createEntityAdapter, createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';
import { COMMENT_MAX_LENGTH, CURRENT_USER_ID, POST_MAX_LENGTH } from '../../../shared/config';
import { seedComments, seedPosts, seedUsers } from './seed';
import type { Comment, Post, User } from './types';

export const usersAdapter = createEntityAdapter<User>();
export const postsAdapter = createEntityAdapter<Post>({
  sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id),
});
export const commentsAdapter = createEntityAdapter<Comment>({
  sortComparer: (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
});

export const initialSocialState = {
  currentUserId: CURRENT_USER_ID,
  users: usersAdapter.setAll(usersAdapter.getInitialState(), seedUsers),
  posts: postsAdapter.setAll(postsAdapter.getInitialState(), seedPosts),
  comments: commentsAdapter.setAll(commentsAdapter.getInitialState(), seedComments),
};

export type SocialState = typeof initialSocialState;

function toggleMembership(ids: string[], userId: string) {
  const index = ids.indexOf(userId);
  if (index < 0) ids.push(userId);
  else ids.splice(index, 1);
}

export function isValidImage(image: string | null): boolean {
  return (
    image === null ||
    (image.length < 2_900_000 &&
      /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(image))
  );
}

const socialSlice = createSlice({
  name: 'social',
  initialState: initialSocialState,
  reducers: {
    postAdded: {
      prepare(text: string, image: string | null = null) {
        return {
          payload: { id: nanoid(), text: text.trim(), image, createdAt: new Date().toISOString() },
        };
      },
      reducer(
        state,
        {
          payload,
        }: PayloadAction<{ id: string; text: string; image: string | null; createdAt: string }>,
      ) {
        const text = payload.text.trim();
        if (!text || text.length > POST_MAX_LENGTH || !isValidImage(payload.image)) return;
        postsAdapter.addOne(state.posts, {
          ...payload,
          text,
          authorId: state.currentUserId,
          updatedAt: null,
          likedBy: [],
          savedBy: [],
          baseLikes: 0,
        });
      },
    },
    postEdited: {
      prepare(id: string, text: string) {
        return { payload: { id, text: text.trim(), updatedAt: new Date().toISOString() } };
      },
      reducer(state, { payload }: PayloadAction<{ id: string; text: string; updatedAt: string }>) {
        const post = state.posts.entities[payload.id];
        const text = payload.text.trim();
        if (
          !post ||
          post.authorId !== state.currentUserId ||
          !text ||
          text.length > POST_MAX_LENGTH
        )
          return;
        postsAdapter.updateOne(state.posts, {
          id: payload.id,
          changes: { text, updatedAt: payload.updatedAt },
        });
      },
    },
    postRemoved(state, { payload: id }: PayloadAction<string>) {
      const post = state.posts.entities[id];
      if (!post || post.authorId !== state.currentUserId) return;
      postsAdapter.removeOne(state.posts, id);
      // One event atomically removes the post and all of its comments.
      const commentIds = state.comments.ids.filter(
        (commentId) => state.comments.entities[commentId].postId === id,
      );
      commentsAdapter.removeMany(state.comments, commentIds);
    },
    postLikeToggled(state, { payload: id }: PayloadAction<string>) {
      const post = state.posts.entities[id];
      if (post) toggleMembership(post.likedBy, state.currentUserId);
    },
    postSaveToggled(state, { payload: id }: PayloadAction<string>) {
      const post = state.posts.entities[id];
      if (post) toggleMembership(post.savedBy, state.currentUserId);
    },
    commentAdded: {
      prepare(postId: string, text: string) {
        return {
          payload: { id: nanoid(), postId, text: text.trim(), createdAt: new Date().toISOString() },
        };
      },
      reducer(
        state,
        { payload }: PayloadAction<{ id: string; postId: string; text: string; createdAt: string }>,
      ) {
        const text = payload.text.trim();
        if (!state.posts.entities[payload.postId] || !text || text.length > COMMENT_MAX_LENGTH)
          return;
        commentsAdapter.addOne(state.comments, {
          ...payload,
          text,
          authorId: state.currentUserId,
          likedBy: [],
        });
      },
    },
    commentRemoved(state, { payload: id }: PayloadAction<string>) {
      const comment = state.comments.entities[id];
      if (comment?.authorId === state.currentUserId) commentsAdapter.removeOne(state.comments, id);
    },
    commentLikeToggled(state, { payload: id }: PayloadAction<string>) {
      const comment = state.comments.entities[id];
      if (comment) toggleMembership(comment.likedBy, state.currentUserId);
    },
  },
});

export const {
  postAdded,
  postEdited,
  postRemoved,
  postLikeToggled,
  postSaveToggled,
  commentAdded,
  commentRemoved,
  commentLikeToggled,
} = socialSlice.actions;
export default socialSlice.reducer;
