/** Лента знает только ID постов; детали каждой записи читает отдельный PostCard. */
import { useAppSelector } from '../../../app/hooks';
import { selectPostIds } from '../../social/model/selectors';
import { PostCard } from '../../social/ui/PostCard';

export function Feed() {
  const ids = useAppSelector(selectPostIds);
  return (
    <section className="feed" aria-label="Лента постов">
      {ids.length > 0 ? (
        // Стабильный key сохраняет соответствие компонентов при добавлении/удалении.
        ids.map((postId) => <PostCard key={postId} postId={postId} />)
      ) : (
        <p className="empty-feed panel" role="status">
          Постов пока нет. Добавьте первый пост.
        </p>
      )}
    </section>
  );
}
