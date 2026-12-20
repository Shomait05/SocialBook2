import { memo, useEffect, useMemo, useRef } from 'react';
import { Bookmark, Globe2, MessageSquare, Pencil, Share2, ThumbsUp, Trash2 } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import {
  makeSelectPostComments,
  selectCurrentUser,
  selectPostById,
  selectUserById,
} from '../model/selectors';
import { postLikeToggled, postSaveToggled } from '../model/socialSlice';
import { commentsToggled, dialogOpened } from '../../feed/model/uiSlice';
import { copyPost } from '../model/commands';
import { Avatar } from '../../../shared/ui/Avatar';
import { IconButton } from '../../../shared/ui/IconButton';
import { formatDate } from '../../../shared/lib/date';
import { CommentList } from './CommentList';

export const PostCard = memo(function PostCard({ postId }: { postId: string }) {
  const dispatch = useAppDispatch();
  const post = useAppSelector((state) => selectPostById(state, postId));
  const author = useAppSelector((state) => selectUserById(state, post?.authorId ?? ''));
  const user = useAppSelector(selectCurrentUser);
  const selectPostComments = useMemo(makeSelectPostComments, []);
  const commentCount = useAppSelector((state) => selectPostComments(state, postId).length);
  const commentsExpanded = useAppSelector((state) => state.ui.comments[postId]?.expanded ?? false);
  const commentInput = useRef<HTMLTextAreaElement>(null);
  const previouslyExpanded = useRef(commentsExpanded);
  useEffect(() => {
    if (commentsExpanded && !previouslyExpanded.current) commentInput.current?.focus();
    previouslyExpanded.current = commentsExpanded;
  }, [commentsExpanded]);
  if (!post || !author) return null;
  const liked = post.likedBy.includes(user.id);
  const saved = post.savedBy.includes(user.id);
  const own = author.id === user.id;
  return (
    <article
      className="panel post-card"
      id={`post-${postId}`}
      aria-labelledby={`post-author-${postId}`}
    >
      <header className="post-header">
        <div className="user-line">
          <Avatar user={author} />
          <div>
            <strong id={`post-author-${postId}`}>{author.name}</strong>
            <span className="post-date">
              <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
              <span aria-hidden="true"> · </span>
              <Globe2 size={12} aria-label="Public post" />
              {post.updatedAt && <span> · Edited</span>}
            </span>
          </div>
        </div>
        <div className="post-tools">
          <IconButton
            label={saved ? 'Unsave post' : 'Save post'}
            aria-pressed={saved}
            className={saved ? 'is-active' : ''}
            onClick={() => dispatch(postSaveToggled(postId))}
          >
            <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
          </IconButton>
          {own && (
            <>
              <IconButton
                label="Edit your post"
                onClick={() => dispatch(dialogOpened({ kind: 'edit', postId, text: post.text }))}
              >
                <Pencil size={17} />
              </IconButton>
              <IconButton
                label="Delete your post"
                onClick={() => dispatch(dialogOpened({ kind: 'delete', postId }))}
              >
                <Trash2 size={17} />
              </IconButton>
            </>
          )}
        </div>
      </header>
      <p className="post-text">{post.text}</p>
      {post.image && (
        <img
          className="post-image"
          src={post.image}
          alt={`Photo shared by ${author.name}`}
          loading="lazy"
        />
      )}
      <div className="post-stats">
        <span>
          <span className="like-dot" aria-hidden="true">
            <ThumbsUp size={11} />
          </span>
          <span aria-label={`${post.baseLikes + post.likedBy.length} likes`}>
            {post.baseLikes + post.likedBy.length}
          </span>
        </span>
        <button
          type="button"
          className="text-button"
          onClick={() => dispatch(commentsToggled(postId))}
        >
          {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
        </button>
      </div>
      <div className="post-actions">
        <button
          type="button"
          aria-pressed={liked}
          className={liked ? 'is-active' : ''}
          onClick={() => dispatch(postLikeToggled(postId))}
        >
          <ThumbsUp size={19} fill={liked ? 'currentColor' : 'none'} />
          <span>Like</span>
        </button>
        <button
          type="button"
          aria-expanded={commentsExpanded}
          aria-controls={`comments-${postId}`}
          onClick={() => dispatch(commentsToggled(postId))}
        >
          <MessageSquare size={19} />
          <span>Comment</span>
        </button>
        <button type="button" onClick={() => void dispatch(copyPost(postId))}>
          <Share2 size={18} />
          <span>Share</span>
        </button>
      </div>
      {commentsExpanded && <CommentList postId={postId} inputRef={commentInput} />}
    </article>
  );
});
