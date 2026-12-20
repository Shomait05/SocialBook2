import { SearchX } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { selectVisiblePostIds } from '../../social/model/selectors';
import { queryChanged, sortChanged, viewChanged } from '../model/uiSlice';
import { PostCard } from '../../social/ui/PostCard';
import type { SortOrder } from '../../social/model/types';

export function Feed() {
  const dispatch = useAppDispatch();
  const ids = useAppSelector(selectVisiblePostIds);
  const view = useAppSelector((state) => state.ui.view);
  const query = useAppSelector((state) => state.ui.query);
  const sort = useAppSelector((state) => state.ui.sort);
  const title = query.trim()
    ? 'Search results'
    : view === 'saved'
      ? 'Saved posts'
      : view === 'mine'
        ? 'My posts'
        : 'News Feed';
  return (
    <section className="feed" aria-labelledby="feed-heading">
      <div className="feed-toolbar">
        <div>
          <h1 id="feed-heading" tabIndex={-1}>
            {title}
          </h1>
          {query.trim() && (
            <p className="secondary-text">
              {ids.length} {ids.length === 1 ? 'result' : 'results'} for “{query}”
            </p>
          )}
        </div>
        <div className="sort-control">
          <label className="visually-hidden" htmlFor="feed-sort">
            Sort posts
          </label>
          <select
            id="feed-sort"
            value={sort}
            onChange={(event) => dispatch(sortChanged(event.target.value as SortOrder))}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
      </div>
      <div className="post-list" aria-live="polite" aria-relevant="additions removals">
        {ids.map((postId) => (
          <PostCard key={postId} postId={postId} />
        ))}
        {ids.length === 0 && (
          <div className="panel empty-state">
            <SearchX size={38} aria-hidden="true" />
            <h2>
              {query
                ? 'No matching posts'
                : view === 'saved'
                  ? 'No saved posts yet'
                  : 'No posts yet'}
            </h2>
            <p>
              {query
                ? 'Try another word or search for a person.'
                : view === 'saved'
                  ? 'Save a post using its bookmark to find it here.'
                  : 'Share a thought to start a conversation.'}
            </p>
            {(query || view !== 'all') && (
              <button
                className="button button--primary"
                type="button"
                onClick={() => {
                  dispatch(queryChanged(''));
                  dispatch(viewChanged('all'));
                }}
              >
                Back to feed
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
