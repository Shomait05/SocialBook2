import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '../../../app/store';
import { commentsAdapter, postsAdapter, usersAdapter } from './socialSlice';

export const { selectById: selectUserById, selectAll: selectAllUsers } = usersAdapter.getSelectors(
  (state: RootState) => state.social.users,
);
export const { selectById: selectPostById, selectAll: selectAllPosts } = postsAdapter.getSelectors(
  (state: RootState) => state.social.posts,
);
export const { selectAll: selectAllComments, selectById: selectCommentById } =
  commentsAdapter.getSelectors((state: RootState) => state.social.comments);
export const selectCurrentUser = (state: RootState) =>
  state.social.users.entities[state.social.currentUserId];

export const selectVisiblePostIds = createSelector(
  [
    selectAllPosts,
    (state: RootState) => state.ui.view,
    (state: RootState) => state.ui.query,
    (state: RootState) => state.ui.sort,
    (state: RootState) => state.social.currentUserId,
    (state: RootState) => state.social.users.entities,
  ],
  (posts, view, query, sort, currentUserId, users) => {
    const search = query.trim().toLocaleLowerCase();
    const filtered = posts.filter((post) => {
      if (view === 'saved' && !post.savedBy.includes(currentUserId)) return false;
      if (view === 'mine' && post.authorId !== currentUserId) return false;
      return (
        !search ||
        `${post.text} ${users[post.authorId]?.name ?? ''}`.toLocaleLowerCase().includes(search)
      );
    });
    if (sort === 'oldest') filtered.reverse();
    return filtered.map((post) => post.id);
  },
);

// Every mounted comment list has its own memoized selector.
export const makeSelectPostComments = () =>
  createSelector(
    [selectAllComments, (_state: RootState, postId: string) => postId],
    (comments, postId) => comments.filter((comment) => comment.postId === postId),
  );

export const selectSavedCount = createSelector(
  [selectAllPosts, (state: RootState) => state.social.currentUserId],
  (posts, userId) => posts.filter((post) => post.savedBy.includes(userId)).length,
);
