import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { dialogClosed, editTextChanged, toastShown } from '../../feed/model/uiSlice';
import { postRemoved } from '../model/socialSlice';
import { saveEditedPost } from '../model/commands';
import { POST_MAX_LENGTH } from '../../../shared/config';
import { Modal } from '../../../shared/ui/Modal';

export function PostDialog() {
  const dispatch = useAppDispatch();
  const dialog = useAppSelector((state) => state.ui.dialog);
  const text = useAppSelector((state) => state.ui.editText);
  if (!dialog) return null;
  const close = () => dispatch(dialogClosed());
  if (dialog.kind === 'delete') {
    return (
      <Modal title="Delete post?" onClose={close}>
        <p className="modal-description">
          This post and its comments will be removed. This cannot be undone.
        </p>
        <div className="modal-actions">
          <button className="button button--secondary" type="button" autoFocus onClick={close}>
            Cancel
          </button>
          <button
            className="button button--danger"
            type="button"
            onClick={() => {
              dispatch(postRemoved(dialog.postId));
              dispatch(toastShown('Your post has been deleted.'));
              document.getElementById('feed-heading')?.focus();
            }}
          >
            Delete post
          </button>
        </div>
      </Modal>
    );
  }
  return (
    <Modal title="Edit post" onClose={close}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          dispatch(saveEditedPost());
        }}
      >
        <label className="visually-hidden" htmlFor="edit-post-text">
          Edit post text
        </label>
        <textarea
          className="edit-textarea"
          id="edit-post-text"
          value={text}
          autoFocus
          maxLength={POST_MAX_LENGTH}
          onChange={(event) => dispatch(editTextChanged(event.target.value))}
        />
        <div className="edit-counter">
          {text.length}/{POST_MAX_LENGTH}
        </div>
        <div className="modal-actions">
          <button className="button button--secondary" type="button" onClick={close}>
            Cancel
          </button>
          <button className="button button--primary" type="submit" disabled={!text.trim()}>
            Save changes
          </button>
        </div>
      </form>
    </Modal>
  );
}
