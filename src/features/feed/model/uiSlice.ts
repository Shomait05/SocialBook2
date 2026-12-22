import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { commentAdded, postAdded, postEdited, postRemoved } from '../../social/model/socialSlice';

export interface CommentDraft {
  expanded: boolean;
  text: string;
  error: string;
}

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
    postDraftChanged(state, { payload }: PayloadAction<string>) {
      state.postDraft = payload;
      state.postError = '';
    },
    postErrorChanged(state, { payload }: PayloadAction<string>) {
      state.postError = payload;
    },
    commentsExpanded(state, { payload: id }: PayloadAction<string>) {
      state.comments[id] = { text: state.comments[id]?.text ?? '', error: '', expanded: true };
    },
    commentsCollapsed(state, { payload: id }: PayloadAction<string>) {
      const draft = state.comments[id];
      if (draft) {
        draft.expanded = false;
        draft.error = '';
      }
    },
    commentDraftChanged(state, { payload }: PayloadAction<{ postId: string; text: string }>) {
      state.comments[payload.postId] = { expanded: true, text: payload.text, error: '' };
    },
    commentErrorChanged(state, { payload }: PayloadAction<{ postId: string; error: string }>) {
      state.comments[payload.postId] = {
        expanded: true,
        text: state.comments[payload.postId]?.text ?? '',
        error: payload.error,
      };
    },
    editOpened(state, { payload }: PayloadAction<{ postId: string; text: string }>) {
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
      state.editing = null;
    },
    storageErrorChanged(state, { payload }: PayloadAction<string>) {
      state.storageError = payload;
    },
    announced(state, { payload }: PayloadAction<string>) {
      state.announcement = payload;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(postAdded, (state) => {
        state.postDraft = '';
        state.postError = '';
      })
      .addCase(postEdited, (state) => {
        state.editing = null;
      })
      .addCase(postRemoved, (state, { payload: id }) => {
        delete state.comments[id];
        if (state.editing?.postId === id) state.editing = null;
      })
      .addCase(commentAdded, (state, { payload }) => {
        state.comments[payload.postId] = { expanded: true, text: '', error: '' };
      });
  },
});

export const {
  postDraftChanged,
  postErrorChanged,
  commentsExpanded,
  commentsCollapsed,
  commentDraftChanged,
  commentErrorChanged,
  editOpened,
  editDraftChanged,
  editErrorChanged,
  editClosed,
  storageErrorChanged,
  announced,
} = uiSlice.actions;
export default uiSlice.reducer;
