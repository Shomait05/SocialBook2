/** Список и форма комментариев одного поста; данные выбираются по postId. */
import { useMemo, type RefObject } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { makeSelectPostComments } from '../model/selectors';
import { commentDraftChanged, commentsCollapsed } from '../../feed/model/uiSlice';
import { deleteComment, publishComment } from '../model/commands';
import { COMMENT_MAX_LENGTH } from '../../../shared/config';
import { Button } from '../../../shared/ui/Button';

export function CommentList({
  postId,
  inputRef,
}: {
  postId: string;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  const dispatch = useAppDispatch();
  // useMemo сохраняет экземпляр selector между рендерами этой карточки.
  const selector = useMemo(makeSelectPostComments, []);
  const comments = useAppSelector((state) => selector(state, postId));
  const draft = useAppSelector((state) => state.ui.comments[postId]?.text ?? '');
  const error = useAppSelector((state) => state.ui.comments[postId]?.error ?? '');
  return (
    <section
      className="comments-section"
      id={`comments-${postId}`}
      aria-label="Комментарии к посту"
    >
      <form
        className="comment-form"
        aria-label="Новый комментарий"
        onSubmit={(event) => {
          // После успешного добавления фокус остаётся в поле следующего комментария.
          event.preventDefault();
          if (dispatch(publishComment(postId))) inputRef.current?.focus();
        }}
      >
        <div className="comment-form__row">
          <label className="visually-hidden" htmlFor={`new-comment-${postId}`}>
            Новый комментарий
          </label>
          <input
            ref={inputRef}
            id={`new-comment-${postId}`}
            type="text"
            className="text-input comment-form__input"
            placeholder="Новый комментарий ..."
            value={draft}
            maxLength={COMMENT_MAX_LENGTH}
            onChange={(event) =>
              dispatch(commentDraftChanged({ postId, text: event.target.value }))
            }
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `comment-error-${postId}` : undefined}
          />
          <Button type="submit" className="comment-form__button" aria-label="Добавить комментарий">
            Добавить
          </Button>
        </div>
        {error && (
          <p className="form-error" id={`comment-error-${postId}`} role="alert">
            {error}
          </p>
        )}
      </form>
      {comments.length > 0 ? (
        <ul className="comment-list">
          {/* key по ID сохраняет соответствие строк после удаления комментария. */}
          {comments.map((comment) => (
            <li className="comment-row" key={comment.id}>
              <p className="comment-text panel">{comment.text}</p>
              <Button
                variant="danger"
                className="comment-row__delete"
                aria-label="Удалить комментарий"
                onClick={() => {
                  dispatch(deleteComment(comment.id));
                  inputRef.current?.focus();
                }}
              >
                Удалить
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="comments-empty">Комментариев пока нет.</p>
      )}
      <Button
        className="comments-hide"
        aria-expanded="true"
        aria-controls={`comments-${postId}`}
        onClick={() => dispatch(commentsCollapsed(postId))}
      >
        Спрятать
      </Button>
    </section>
  );
}
