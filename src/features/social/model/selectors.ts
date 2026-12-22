import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '../../../app/store';
import { commentsAdapter, postsAdapter } from './socialSlice';

export const { selectById: selectPostById, selectIds: selectPostIds } = postsAdapter.getSelectors(
  (state: RootState) => state.social.posts,
);
export const { selectAll: selectAllComments } = commentsAdapter.getSelectors(
  (state: RootState) => state.social.comments,
);

export const makeSelectPostComments = () =>
  createSelector(
    [selectAllComments, (_state: RootState, postId: string) => postId],
    (comments, postId) => comments.filter((comment) => comment.postId === postId),
  );
