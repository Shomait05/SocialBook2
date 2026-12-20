import { Header } from '../widgets/Header';
import { Sidebar } from '../widgets/Sidebar';
import { Community } from '../widgets/Community';
import { PostComposer } from '../features/social/ui/PostComposer';
import { Feed } from '../features/feed/ui/Feed';
import { PostDialog } from '../features/social/ui/PostDialog';
import { Toast } from '../shared/ui/Toast';
import { useAppSelector } from './hooks';

export function App() {
  const storageError = useAppSelector((state) => state.ui.storageError);
  return (
    <>
      <a className="skip-link" href="#feed">
        Skip to feed
      </a>
      <Header />
      <div className="app-layout">
        <Sidebar />
        <main id="feed" className="main-column" tabIndex={-1}>
          {storageError && (
            <p className="storage-notice" role="alert">
              {storageError}
            </p>
          )}
          <PostComposer />
          <Feed />
        </main>
        <Community />
      </div>
      <PostDialog />
      <Toast />
    </>
  );
}
