import { nanoid } from '@reduxjs/toolkit';
import type { AppThunk } from '../../../app/store';
import {
  COMMENT_MAX_LENGTH,
  IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
  POST_MAX_LENGTH,
} from '../../../shared/config';
import {
  draftErrorChanged,
  draftImageRequested,
  draftImageResolved,
  toastShown,
} from '../../feed/model/uiSlice';
import { commentAdded, isValidImage, postAdded, postEdited } from './socialSlice';

export const publishPost = (): AppThunk<boolean> => (dispatch, getState) => {
  const { text, image, imageLoading } = getState().ui.draft;
  if (imageLoading) return false;
  if (!text.trim() || text.trim().length > POST_MAX_LENGTH || !isValidImage(image)) {
    dispatch(draftErrorChanged(`Write a post between 1 and ${POST_MAX_LENGTH} characters.`));
    return false;
  }
  dispatch(postAdded(text, image));
  dispatch(toastShown('Your post has been published.'));
  return true;
};

export const publishComment =
  (postId: string): AppThunk<boolean> =>
  (dispatch, getState) => {
    const state = getState();
    const text = state.ui.comments[postId]?.text.trim() ?? '';
    if (!state.social.posts.entities[postId] || !text || text.length > COMMENT_MAX_LENGTH)
      return false;
    dispatch(commentAdded(postId, text));
    return true;
  };

export const saveEditedPost = (): AppThunk<boolean> => (dispatch, getState) => {
  const { ui, social } = getState();
  if (ui.dialog?.kind !== 'edit') return false;
  const post = social.posts.entities[ui.dialog.postId];
  const text = ui.editText.trim();
  if (!post || post.authorId !== social.currentUserId || !text || text.length > POST_MAX_LENGTH)
    return false;
  dispatch(postEdited(post.id, text));
  dispatch(toastShown('Your post has been updated.'));
  return true;
};

export const copyPost =
  (postId: string): AppThunk<Promise<void>> =>
  async (dispatch, getState) => {
    const { social } = getState();
    const post = social.posts.entities[postId];
    if (!post) return;
    const author = social.users.entities[post.authorId];
    try {
      await navigator.clipboard.writeText(
        `${author.name}: ${post.text}\n${window.location.href.split('#')[0]}#post-${post.id}`,
      );
      dispatch(toastShown('Post text and link copied to clipboard.'));
    } catch {
      dispatch(
        toastShown(
          'Copying is unavailable in this browser. You can select and copy the post text.',
        ),
      );
    }
  };

// Files and FileReaders stay outside Redux; only a validated data URL is dispatched.
export const attachImage =
  (file: File): AppThunk<Promise<void>> =>
  async (dispatch) => {
    const requestId = nanoid();
    dispatch(draftImageRequested(requestId));
    if (!IMAGE_MIME_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES || file.size === 0) {
      dispatch(
        draftImageResolved({
          requestId,
          image: null,
          error: 'Choose a JPG, PNG, WebP or GIF image up to 2 MB.',
        }),
      );
      return;
    }
    try {
      const image = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === 'string'
            ? resolve(reader.result)
            : reject(new Error('Invalid image'));
        reader.onerror = () => reject(new Error('Could not read image'));
        reader.onabort = () => reject(new Error('Image read cancelled'));
        reader.readAsDataURL(file);
      });
      if (!isValidImage(image)) throw new Error('Unsupported image');
      // Decode the pixels too: a text file renamed to .jpg must not become a broken post.
      await new Promise<void>((resolve, reject) => {
        const preview = new Image();
        preview.onload = () =>
          preview.naturalWidth > 0 ? resolve() : reject(new Error('Invalid image'));
        preview.onerror = () => reject(new Error('Invalid image'));
        preview.src = image;
      });
      dispatch(draftImageResolved({ requestId, image }));
    } catch {
      dispatch(
        draftImageResolved({
          requestId,
          image: null,
          error: 'This image could not be opened. Please choose another one.',
        }),
      );
    }
  };
