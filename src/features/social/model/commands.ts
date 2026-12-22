import type { AppThunk } from '../../../app/store';
import {
  COMMENT_MAX_LENGTH,
  MAX_COMMENTS,
  MAX_POSTS,
  POST_MAX_LENGTH,
} from '../../../shared/config';
import {
  announced,
  commentErrorChanged,
  editErrorChanged,
  editOpened,
  postErrorChanged,
} from '../../feed/model/uiSlice';
import { commentAdded, commentRemoved, postAdded, postEdited, postRemoved } from './socialSlice';

export const publishPost = (): AppThunk<boolean> => (dispatch, getState) => {
  const { social, ui } = getState();
  const text = ui.postDraft.trim();
  if (!text || text.length > POST_MAX_LENGTH) {
    dispatch(postErrorChanged(`Введите текст поста от 1 до ${POST_MAX_LENGTH} символов.`));
    return false;
  }
  if (social.posts.ids.length >= MAX_POSTS) {
    dispatch(postErrorChanged(`Достигнут лимит: ${MAX_POSTS} постов. Удалите ненужные записи.`));
    return false;
  }
  dispatch(postAdded(text));
  dispatch(announced('Пост добавлен.'));
  return true;
};

export const publishComment =
  (postId: string): AppThunk<boolean> =>
  (dispatch, getState) => {
    const { social, ui } = getState();
    if (!social.posts.entities[postId]) return false;
    const text = ui.comments[postId]?.text.trim() ?? '';
    if (!text || text.length > COMMENT_MAX_LENGTH) {
      dispatch(
        commentErrorChanged({
          postId,
          error: `Введите комментарий от 1 до ${COMMENT_MAX_LENGTH} символов.`,
        }),
      );
      return false;
    }
    if (social.comments.ids.length >= MAX_COMMENTS) {
      dispatch(
        commentErrorChanged({
          postId,
          error: 'Достигнут лимит комментариев. Удалите ненужные записи.',
        }),
      );
      return false;
    }
    dispatch(commentAdded(postId, text));
    dispatch(announced('Комментарий добавлен.'));
    return true;
  };

export const beginEditPost =
  (postId: string): AppThunk =>
  (dispatch, getState) => {
    const post = getState().social.posts.entities[postId];
    if (post) dispatch(editOpened({ postId, text: post.text }));
  };

export const saveEditedPost = (): AppThunk<boolean> => (dispatch, getState) => {
  const { social, ui } = getState();
  if (!ui.editing || !social.posts.entities[ui.editing.postId]) return false;
  const text = ui.editing.text.trim();
  if (!text || text.length > POST_MAX_LENGTH) {
    dispatch(editErrorChanged(`Текст поста должен содержать от 1 до ${POST_MAX_LENGTH} символов.`));
    return false;
  }
  dispatch(postEdited({ id: ui.editing.postId, text }));
  dispatch(announced('Изменения сохранены.'));
  return true;
};

export const deletePost =
  (id: string): AppThunk =>
  (dispatch, getState) => {
    if (!getState().social.posts.entities[id]) return;
    dispatch(postRemoved(id));
    dispatch(announced('Пост и его комментарии удалены.'));
  };

export const deleteComment =
  (id: string): AppThunk =>
  (dispatch, getState) => {
    if (!getState().social.comments.entities[id]) return;
    dispatch(commentRemoved(id));
    dispatch(announced('Комментарий удалён.'));
  };
