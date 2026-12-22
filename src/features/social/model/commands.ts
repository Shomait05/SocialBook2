/**
 * Команды приложения — thunk actions, объединяющие один пользовательский сценарий.
 * getState читает актуальные данные, dispatch последовательно меняет social и ui.
 * Проверки выполняются до сохранения, поэтому неудачный ввод остаётся в форме.
 */
import type { AppThunk } from '../../../app/store';
import {
  COMMENT_MAX_LENGTH,
  MAX_COMMENTS,
  MAX_POSTS,
  POST_MAX_LENGTH,
} from '../../../shared/config';
import {
  announced,
  commentDraftCleared,
  commentErrorChanged,
  editClosed,
  editErrorChanged,
  editOpened,
  postErrorChanged,
  postDraftCleared,
} from '../../feed/model/uiSlice';
import { commentAdded, commentRemoved, postAdded, postEdited, postRemoved } from './socialSlice';

/** Публикует пост; возвращает true, когда форма может вернуть фокус в поле ввода. */
export const publishPost = (): AppThunk<boolean> => (dispatch, getState) => {
  const { social, ui } = getState();
  const text = ui.postDraft.trim();
  // Пробелы по краям не считаются содержимым. Лимит дополнительно защищает память браузера.
  if (!text || text.length > POST_MAX_LENGTH) {
    dispatch(postErrorChanged(`Введите текст поста от 1 до ${POST_MAX_LENGTH} символов.`));
    return false;
  }
  if (social.posts.ids.length >= MAX_POSTS) {
    dispatch(postErrorChanged(`Достигнут лимит: ${MAX_POSTS} постов. Удалите ненужные записи.`));
    return false;
  }
  dispatch(postAdded(text));
  dispatch(postDraftCleared());
  dispatch(announced('Пост добавлен.'));
  return true;
};

/** Добавляет комментарий только к существующему посту и очищает только его форму. */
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
    dispatch(commentDraftCleared(postId));
    dispatch(announced('Комментарий добавлен.'));
    return true;
  };

/** Открывает окно с актуальным текстом из social, а не с устаревшей копией из компонента. */
export const beginEditPost =
  (postId: string): AppThunk =>
  (dispatch, getState) => {
    const post = getState().social.posts.entities[postId];
    if (post) dispatch(editOpened({ postId, text: post.text }));
  };

/** Подтверждение — единственный момент, когда черновик диалога заменяет текст поста. */
export const saveEditedPost = (): AppThunk<boolean> => (dispatch, getState) => {
  const { social, ui } = getState();
  if (!ui.editing || !social.posts.entities[ui.editing.postId]) return false;
  const text = ui.editing.text.trim();
  if (!text || text.length > POST_MAX_LENGTH) {
    dispatch(editErrorChanged(`Текст поста должен содержать от 1 до ${POST_MAX_LENGTH} символов.`));
    return false;
  }
  dispatch(postEdited({ id: ui.editing.postId, text }));
  dispatch(editClosed());
  dispatch(announced('Изменения сохранены.'));
  return true;
};

/** Удаление поста каскадно удаляет его комментарии в одном domain reducer. */
export const deletePost =
  (id: string): AppThunk =>
  (dispatch, getState) => {
    if (!getState().social.posts.entities[id]) return;
    dispatch(postRemoved(id));
    dispatch(announced('Пост и его комментарии удалены.'));
  };

/** Счётчик отдельно не уменьшаем: selector пересчитает его по оставшимся комментариям. */
export const deleteComment =
  (id: string): AppThunk =>
  (dispatch, getState) => {
    if (!getState().social.comments.entities[id]) return;
    dispatch(commentRemoved(id));
    dispatch(announced('Комментарий удалён.'));
  };
