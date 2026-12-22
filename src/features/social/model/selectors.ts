/** Selectors скрывают устройство store от компонентов и вычисляют производные данные. */
import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '../../../app/store';
import { commentsAdapter, postsAdapter } from './socialSlice';

// Лента подписывается на ID, а каждая карточка отдельно — на свой объект поста.
export const { selectById: selectPostById, selectIds: selectPostIds } = postsAdapter.getSelectors(
  (state: RootState) => state.social.posts,
);
export const { selectAll: selectAllComments } = commentsAdapter.getSelectors(
  (state: RootState) => state.social.comments,
);

/**
 * Фабрика выдаёт каждой карточке собственный memoized selector.
 * Массив комментариев и его length вычисляются из единственного источника данных,
 * поэтому удаление комментария не требует ручного исправления счётчика в посте.
 */
export const makeSelectPostComments = () =>
  createSelector(
    [selectAllComments, (_state: RootState, postId: string) => postId],
    (comments, postId) => comments.filter((comment) => comment.postId === postId),
  );
