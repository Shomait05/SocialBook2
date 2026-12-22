/**
 * Состояние интерфейса: ввод пользователя, раскрытие комментариев и диалог.
 * Опубликованные посты и комментарии находятся в другом slice — social.
 * Поэтому можно отменить редактирование, не изменяя сохранённый пост.
 */
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { postRemoved } from '../../social/model/socialSlice';

/** Отдельный черновик для каждой карточки: ввод в одном посте не мешает другому. */
export interface CommentDraft {
  /** Показывать ли список комментариев и форму добавления. */
  expanded: boolean;
  /** Ещё не опубликованный текст. */
  text: string;
  /** Сообщение об ошибке именно этой формы. */
  error: string;
}

// В макете второй пост сразу раскрыт. У остальных карточек expanded по умолчанию false.
const initialState = {
  postDraft: '',
  postError: '',
  comments: {
    'post-2': { expanded: true, text: '', error: '' },
  } as Record<string, CommentDraft>,
  editing: null as { postId: string; text: string; error: string } | null,
  storageError: '',
  announcement: '',
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    // Controlled input: его значение берётся из Redux и обновляется этим action.
    postDraftChanged(state, { payload }: PayloadAction<string>) {
      state.postDraft = payload;
      state.postError = '';
    },
    postErrorChanged(state, { payload }: PayloadAction<string>) {
      state.postError = payload;
    },
    // Команда publishPost вызывает очистку только после успешной записи данных.
    postDraftCleared(state) {
      state.postDraft = '';
      state.postError = '';
    },
    commentsExpanded(state, { payload: id }: PayloadAction<string>) {
      state.comments[id] = { text: state.comments[id]?.text ?? '', error: '', expanded: true };
    },
    commentsCollapsed(state, { payload: id }: PayloadAction<string>) {
      // Сворачивание не удаляет введённый текст — пользователь сможет продолжить позже.
      const draft = state.comments[id];
      if (draft) {
        draft.expanded = false;
        draft.error = '';
      }
    },
    commentDraftChanged(state, { payload }: PayloadAction<{ postId: string; text: string }>) {
      state.comments[payload.postId] = { expanded: true, text: payload.text, error: '' };
    },
    commentDraftCleared(state, { payload: postId }: PayloadAction<string>) {
      state.comments[postId] = { expanded: true, text: '', error: '' };
    },
    commentErrorChanged(state, { payload }: PayloadAction<{ postId: string; error: string }>) {
      state.comments[payload.postId] = {
        expanded: true,
        text: state.comments[payload.postId]?.text ?? '',
        error: payload.error,
      };
    },
    editOpened(state, { payload }: PayloadAction<{ postId: string; text: string }>) {
      // Копируем текст в черновик. Сам пост изменится только по кнопке «Подтвердить».
      state.editing = { ...payload, error: '' };
    },
    editDraftChanged(state, { payload }: PayloadAction<string>) {
      if (state.editing) {
        state.editing.text = payload;
        state.editing.error = '';
      }
    },
    editErrorChanged(state, { payload }: PayloadAction<string>) {
      if (state.editing) state.editing.error = payload;
    },
    editClosed(state) {
      // Отмена просто убирает черновик; откатывать social не требуется.
      state.editing = null;
    },
    storageErrorChanged(state, { payload }: PayloadAction<string>) {
      state.storageError = payload;
    },
    announced(state, { payload }: PayloadAction<string>) {
      // Текст прочитает aria-live область: отдельное видимое уведомление макету не нужно.
      state.announcement = payload;
    },
  },
  extraReducers(builder) {
    // При удалении сущности её временное UI-состояние тоже больше не нужно.
    // Другие формы очищают команды после проверки, а не любой входящий domain action:
    // отклонённое reducer действие не должно уничтожать пользовательский черновик.
    builder.addCase(postRemoved, (state, { payload: id }) => {
      delete state.comments[id];
      if (state.editing?.postId === id) state.editing = null;
    });
  },
});

export const {
  postDraftChanged,
  postErrorChanged,
  postDraftCleared,
  commentsExpanded,
  commentsCollapsed,
  commentDraftChanged,
  commentDraftCleared,
  commentErrorChanged,
  editOpened,
  editDraftChanged,
  editErrorChanged,
  editClosed,
  storageErrorChanged,
  announced,
} = uiSlice.actions;
export default uiSlice.reducer;
