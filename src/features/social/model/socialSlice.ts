/**
 * Опубликованные данные. Две нормализованные коллекции находятся в одном domain slice,
 * потому что удаление поста и его комментариев должно происходить атомарно.
 * В каждом reducer RTK использует Immer: запись в draft создаёт новое immutable state.
 */
import { createEntityAdapter, createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';
import {
  COMMENT_MAX_LENGTH,
  MAX_COMMENTS,
  MAX_POSTS,
  POST_MAX_LENGTH,
} from '../../../shared/config';
import { seedComments, seedPosts } from './seed';
import type { Comment, Post } from './types';

// Adapter хранит { ids, entities }: один экземпляр каждой сущности, быстрый поиск по ID.
// Новые посты идут сверху; ID даёт стабильный порядок при совпадении времени.
export const postsAdapter = createEntityAdapter<Post>({
  sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id),
});
// Комментарии идут в порядке добавления, от ранних к поздним.
export const commentsAdapter = createEntityAdapter<Comment>({
  sortComparer: (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
});

// Эти примеры используются только при отсутствии корректного сохранения.
export const initialSocialState = {
  posts: postsAdapter.setAll(postsAdapter.getInitialState(), seedPosts),
  comments: commentsAdapter.setAll(commentsAdapter.getInitialState(), seedComments),
};
export type SocialState = typeof initialSocialState;

/** Защитная проверка также работает при прямом dispatch, минуя форму. */
function validText(text: string, limit: number) {
  return text.trim().length > 0 && text.trim().length <= limit;
}

const socialSlice = createSlice({
  name: 'social',
  initialState: initialSocialState,
  reducers: {
    postAdded: {
      prepare(text: string) {
        // ID и время создаются до reducer: повторное применение action детерминировано.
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
      // Меняется только текст. ID, время создания и связанные комментарии сохраняются.
      if (!state.posts.entities[payload.id] || !validText(payload.text, POST_MAX_LENGTH)) return;
      postsAdapter.updateOne(state.posts, {
        id: payload.id,
        changes: { text: payload.text.trim() },
      });
    },
    postRemoved(state, { payload: id }: PayloadAction<string>) {
      if (!state.posts.entities[id]) return;
      postsAdapter.removeOne(state.posts, id);
      // Один action удаляет обе стороны связи: в store не останется потерянных комментариев.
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
        // Без существующего родительского поста комментарий создаваться не должен.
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
      // Отсутствующий ID adapter обрабатывает как безопасное отсутствие изменений.
      commentsAdapter.removeOne(state.comments, id);
    },
  },
});

// createSlice генерирует action creators; строки type вручную в компонентах не повторяются.
export const { postAdded, postEdited, postRemoved, commentAdded, commentRemoved } =
  socialSlice.actions;
export default socialSlice.reducer;
