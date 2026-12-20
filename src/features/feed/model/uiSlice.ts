import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { FeedView, SortOrder } from '../../social/model/types';
import { commentAdded, postAdded, postEdited, postRemoved } from '../../social/model/socialSlice';

type Dialog = { kind: 'delete'; postId: string } | { kind: 'edit'; postId: string } | null;

const initialState = {
  view: 'all' as FeedView,
  query: '',
  sort: 'newest' as SortOrder,
  draft: {
    text: '',
    image: null as string | null,
    error: '',
    imageLoading: false,
    imageRequestId: null as string | null,
  },
  comments: {} as Record<string, { expanded: boolean; text: string; error: string }>,
  dialog: null as Dialog,
  editText: '',
  mobileMenuOpen: false,
  toast: '',
  storageError: '',
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    viewChanged(state, { payload }: PayloadAction<FeedView>) {
      state.view = payload;
      state.mobileMenuOpen = false;
    },
    queryChanged(state, { payload }: PayloadAction<string>) {
      state.query = payload;
    },
    sortChanged(state, { payload }: PayloadAction<SortOrder>) {
      state.sort = payload;
    },
    draftChanged(state, { payload }: PayloadAction<string>) {
      state.draft.text = payload;
      state.draft.error = '';
    },
    draftImageRequested(state, { payload }: PayloadAction<string>) {
      state.draft.imageLoading = true;
      state.draft.imageRequestId = payload;
      state.draft.error = '';
    },
    draftImageResolved(
      state,
      { payload }: PayloadAction<{ requestId: string; image: string | null; error?: string }>,
    ) {
      if (state.draft.imageRequestId !== payload.requestId) return;
      state.draft.imageLoading = false;
      state.draft.image = payload.image;
      state.draft.error = payload.error ?? '';
      state.draft.imageRequestId = null;
    },
    draftImageRemoved(state) {
      state.draft.image = null;
      state.draft.imageLoading = false;
      state.draft.imageRequestId = null;
    },
    draftErrorChanged(state, { payload }: PayloadAction<string>) {
      state.draft.error = payload;
    },
    commentsToggled(state, { payload: id }: PayloadAction<string>) {
      const previous = state.comments[id];
      state.comments[id] = { text: previous?.text ?? '', error: '', expanded: !previous?.expanded };
    },
    commentDraftChanged(state, { payload }: PayloadAction<{ postId: string; text: string }>) {
      state.comments[payload.postId] = { expanded: true, text: payload.text, error: '' };
    },
    dialogOpened(state, { payload }: PayloadAction<NonNullable<Dialog> & { text?: string }>) {
      state.dialog = { kind: payload.kind, postId: payload.postId };
      state.editText = payload.text ?? '';
    },
    dialogClosed(state) {
      state.dialog = null;
      state.editText = '';
    },
    editTextChanged(state, { payload }: PayloadAction<string>) {
      state.editText = payload;
    },
    mobileMenuToggled(state) {
      state.mobileMenuOpen = !state.mobileMenuOpen;
    },
    mobileMenuClosed(state) {
      state.mobileMenuOpen = false;
    },
    toastShown(state, { payload }: PayloadAction<string>) {
      state.toast = payload;
    },
    toastDismissed(state) {
      state.toast = '';
    },
    storageErrorChanged(state, { payload }: PayloadAction<string>) {
      state.storageError = payload;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(postAdded, (state) => {
        state.draft = { ...initialState.draft };
        state.view = 'all';
        state.query = '';
        state.sort = 'newest';
      })
      .addCase(postEdited, (state) => {
        state.dialog = null;
        state.editText = '';
      })
      .addCase(postRemoved, (state, { payload }) => {
        delete state.comments[payload];
        state.dialog = null;
        state.editText = '';
      })
      .addCase(commentAdded, (state, { payload }) => {
        state.comments[payload.postId] = { expanded: true, text: '', error: '' };
      });
  },
});

export const {
  viewChanged,
  queryChanged,
  sortChanged,
  draftChanged,
  draftImageRequested,
  draftImageResolved,
  draftImageRemoved,
  draftErrorChanged,
  commentsToggled,
  commentDraftChanged,
  dialogOpened,
  dialogClosed,
  editTextChanged,
  mobileMenuToggled,
  mobileMenuClosed,
  toastShown,
  toastDismissed,
  storageErrorChanged,
} = uiSlice.actions;
export default uiSlice.reducer;
