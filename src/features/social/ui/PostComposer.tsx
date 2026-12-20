import { useRef, type FormEvent } from 'react';
import { Globe2, ImagePlus, Send, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { selectCurrentUser } from '../model/selectors';
import { draftChanged, draftImageRemoved } from '../../feed/model/uiSlice';
import { attachImage, publishPost } from '../model/commands';
import { POST_MAX_LENGTH } from '../../../shared/config';
import { Avatar } from '../../../shared/ui/Avatar';
import { IconButton } from '../../../shared/ui/IconButton';

export function PostComposer() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const draft = useAppSelector((state) => state.ui.draft);
  const imageInput = useRef<HTMLInputElement>(null);
  const textInput = useRef<HTMLTextAreaElement>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (dispatch(publishPost())) textInput.current?.focus();
  };
  return (
    <section className="panel post-composer" aria-labelledby="composer-heading">
      <h2 className="visually-hidden" id="composer-heading">
        Create a post
      </h2>
      <div className="user-line">
        <Avatar user={user} />
        <div>
          <strong>{user.name}</strong>
          <span className="post-visibility">
            <Globe2 size={12} aria-hidden="true" /> Public
          </span>
        </div>
      </div>
      <form onSubmit={submit}>
        <label className="visually-hidden" htmlFor="post-text">
          Post text
        </label>
        <textarea
          ref={textInput}
          id="post-text"
          className="composer-textarea"
          placeholder={`What's on your mind, ${user.name.split(' ')[0]}?`}
          value={draft.text}
          maxLength={POST_MAX_LENGTH}
          onChange={(event) => dispatch(draftChanged(event.target.value))}
          aria-describedby={draft.error ? 'post-error post-counter' : 'post-counter'}
          aria-invalid={Boolean(draft.error)}
          onKeyDown={(event) => {
            if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
              event.preventDefault();
              if (dispatch(publishPost())) textInput.current?.focus();
            }
          }}
        />
        {draft.image && (
          <div className="attachment-preview">
            <img src={draft.image} alt="Image attached to your new post" />
            <IconButton label="Remove attached image" onClick={() => dispatch(draftImageRemoved())}>
              <X size={18} />
            </IconButton>
          </div>
        )}
        {draft.error && (
          <p className="form-error" id="post-error" role="alert">
            {draft.error}
          </p>
        )}
        <div className="composer-footer">
          <input
            className="visually-hidden"
            tabIndex={-1}
            ref={imageInput}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            aria-label="Choose an image"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void dispatch(attachImage(file));
              event.target.value = '';
            }}
          />
          <button
            type="button"
            className="attachment-button"
            disabled={draft.imageLoading}
            onClick={() => imageInput.current?.click()}
          >
            <ImagePlus size={20} />
            <span>{draft.imageLoading ? 'Opening image…' : 'Photo'}</span>
          </button>
          <span
            className="character-count"
            id="post-counter"
            aria-label={`${draft.text.length} of ${POST_MAX_LENGTH} characters`}
          >
            {draft.text.length}/{POST_MAX_LENGTH}
          </span>
          <button
            className="button button--primary"
            type="submit"
            disabled={!draft.text.trim() || draft.imageLoading}
          >
            <Send size={16} aria-hidden="true" /> Post
          </button>
        </div>
      </form>
    </section>
  );
}
