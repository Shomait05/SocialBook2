import { memo, useEffect, useMemo, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { makeSelectPostComments, selectPostById } from '../model/selectors';
import { commentsExpanded } from '../../feed/model/uiSlice';
import { beginEditPost, deletePost } from '../model/commands';
import { Button } from '../../../shared/ui/Button';
import { CommentList } from './CommentList';

export const PostCard = memo(function PostCard({ postId }: { postId: string }) {
  const dispatch = useAppDispatch();
  const post = useAppSelector((state) => selectPostById(state, postId));
  const selector = useMemo(makeSelectPostComments, []);
  const commentCount = useAppSelector((state) => selector(state, postId).length);
  const expanded = useAppSelector((state) => state.ui.comments[postId]?.expanded ?? false);
  const commentInputRef = useRef<HTMLInputElement>(null);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const previousExpanded = useRef(expanded);
  useEffect(() => {
    if (expanded !== previousExpanded.current) {
      if (expanded) commentInputRef.current?.focus();
      else expandButtonRef.current?.focus();
    }
    previousExpanded.current = expanded;
  }, [expanded]);
  if (!post) return null;
  return (
    <article
      className={`post-card panel${expanded ? ' post-card--expanded' : ''}`}
      aria-label="Пост"
      id={postId}
    >
      <p className="post-text">{post.text}</p>
      {expanded ? (
        <CommentList postId={postId} inputRef={commentInputRef} />
      ) : (
        <footer className="post-actions">
          <Button
            ref={expandButtonRef}
            className="post-actions__comments"
            aria-expanded="false"
            aria-controls={`comments-${postId}`}
            onClick={() => dispatch(commentsExpanded(postId))}
          >
            Комментарии
          </Button>
          <span className="post-actions__count">Количество комментарий - {commentCount}</span>
          <Button className="post-actions__edit" onClick={() => dispatch(beginEditPost(postId))}>
            Изменить
          </Button>
          <Button
            variant="danger"
            className="post-actions__delete"
            aria-label="Удалить пост"
            onClick={() => {
              dispatch(deletePost(postId));
              document.getElementById('new-post')?.focus();
            }}
          >
            Удалить
          </Button>
        </footer>
      )}
    </article>
  );
});
