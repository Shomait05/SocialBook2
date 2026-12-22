import { useAppSelector } from './hooks';
import { PostComposer } from '../features/social/ui/PostComposer';
import { Feed } from '../features/feed/ui/Feed';
import { PostDialog } from '../features/social/ui/PostDialog';

export function App() {
  const storageError = useAppSelector((state) => state.ui.storageError);
  const announcement = useAppSelector((state) => state.ui.announcement);
  return (
    <>
      <main className="app-layout">
        <h1 className="visually-hidden">Social Book — посты и комментарии</h1>
        {storageError && (
          <p className="storage-notice" role="alert">
            {storageError}
          </p>
        )}
        <PostComposer />
        <Feed />
      </main>
      <PostDialog />
      <div className="visually-hidden" role="status" aria-live="polite">
        {announcement}
      </div>
    </>
  );
}
