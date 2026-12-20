import { memo, useMemo, type RefObject } from 'react';
import { Send, ThumbsUp, Trash2 } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { makeSelectPostComments, selectCurrentUser, selectUserById } from '../model/selectors';
import { commentLikeToggled, commentRemoved } from '../model/socialSlice';
import { commentDraftChanged } from '../../feed/model/uiSlice';
import { publishComment } from '../model/commands';
import { COMMENT_MAX_LENGTH } from '../../../shared/config';
import { Avatar } from '../../../shared/ui/Avatar';
import { IconButton } from '../../../shared/ui/IconButton';
import { formatDate } from '../../../shared/lib/date';
import type { Comment } from '../model/types';

const CommentItem = memo(function CommentItem({ comment }: { comment: Comment }) {
  const dispatch = useAppDispatch();
  const author = useAppSelector((state) => selectUserById(state, comment.authorId));
  const currentUser = useAppSelector(selectCurrentUser);
  if (!author) return null;
  const liked = comment.likedBy.includes(currentUser.id);
  return (
    <li className="comment-item">
      <Avatar user={author} size="small" />
      <div className="comment-content">
        <div className="comment-bubble">
          <strong>{author.name}</strong>
          <p>{comment.text}</p>
        </div>
        <div className="comment-meta">
          <time dateTime={comment.createdAt}>{formatDate(comment.createdAt)}</time>
          <button
            type="button"
            className={`text-button${liked ? ' is-active' : ''}`}
            aria-pressed={liked}
            aria-label={`Like comment by ${author.name}`}
            onClick={() => dispatch(commentLikeToggled(comment.id))}
          >
            <ThumbsUp size={12} /> Like
            {comment.likedBy.length > 0 ? ` · ${comment.likedBy.length}` : ''}
          </button>
        </div>
      </div>
      {comment.authorId === currentUser.id && (
        <IconButton
          label="Delete your comment"
          onClick={() => dispatch(commentRemoved(comment.id))}
        >
          <Trash2 size={15} />
        </IconButton>
      )}
    </li>
  );
});

export function CommentList({
  postId,
  inputRef,
}: {
  postId: string;
  inputRef: RefObject<HTMLTextAreaElement | null>;
}) {
  const dispatch = useAppDispatch();
  const selectPostComments = useMemo(makeSelectPostComments, []);
  const comments = useAppSelector((state) => selectPostComments(state, postId));
  const user = useAppSelector(selectCurrentUser);
  const draft = useAppSelector((state) => state.ui.comments[postId]?.text ?? '');
  return (
    <section className="comments-section" id={`comments-${postId}`} aria-label="Comments">
      {comments.length > 0 ? (
        <ul className="comments-list">
          {comments.map((comment) => (
            <CommentItem key={comment.id} comment={comment} />
          ))}
        </ul>
      ) : (
        <p className="empty-comments">Be the first to leave a comment.</p>
      )}
      <form
        className="comment-form"
        aria-label="Add a comment"
        onSubmit={(event) => {
          event.preventDefault();
          if (dispatch(publishComment(postId))) inputRef.current?.focus();
        }}
      >
        <Avatar user={user} size="small" />
        <div className="comment-input-wrap">
          <label className="visually-hidden" htmlFor={`comment-input-${postId}`}>
            Write a comment
          </label>
          <textarea
            ref={inputRef}
            id={`comment-input-${postId}`}
            placeholder="Write a comment…"
            value={draft}
            maxLength={COMMENT_MAX_LENGTH}
            rows={1}
            onChange={(event) =>
              dispatch(commentDraftChanged({ postId, text: event.target.value }))
            }
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                dispatch(publishComment(postId));
              }
            }}
          />
          <IconButton label="Publish comment" type="submit" disabled={!draft.trim()}>
            <Send size={18} />
          </IconButton>
        </div>
      </form>
      {draft.length > COMMENT_MAX_LENGTH - 100 && (
        <span className="comment-counter">
          {draft.length}/{COMMENT_MAX_LENGTH}
        </span>
      )}
    </section>
  );
}
