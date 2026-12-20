import { Bookmark, Home, PenLine } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { mobileMenuClosed, viewChanged } from '../features/feed/model/uiSlice';
import { selectCurrentUser, selectSavedCount } from '../features/social/model/selectors';
import { Avatar } from '../shared/ui/Avatar';
import type { FeedView } from '../features/social/model/types';

const navigation = [
  { view: 'all' as FeedView, label: 'News Feed', icon: Home },
  { view: 'saved' as FeedView, label: 'Saved posts', icon: Bookmark },
  { view: 'mine' as FeedView, label: 'My posts', icon: PenLine },
];

export function Sidebar() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const view = useAppSelector((state) => state.ui.view);
  const isOpen = useAppSelector((state) => state.ui.mobileMenuOpen);
  const savedCount = useAppSelector(selectSavedCount);
  return (
    <>
      {isOpen && (
        <button
          className="navigation-backdrop"
          aria-label="Close navigation"
          onClick={() => dispatch(mobileMenuClosed())}
        />
      )}
      <aside className={`left-sidebar${isOpen ? ' left-sidebar--open' : ''}`}>
        <button
          className="sidebar-profile"
          type="button"
          onClick={() => dispatch(viewChanged('mine'))}
        >
          <Avatar user={user} />
          <span>
            <strong>{user.name}</strong>
            <small>@{user.handle}</small>
          </span>
        </button>
        <nav id="main-navigation" aria-label="Main navigation">
          {navigation.map(({ view: itemView, label, icon: Icon }) => (
            <button
              type="button"
              key={itemView}
              className={`nav-item${view === itemView ? ' nav-item--active' : ''}`}
              aria-current={view === itemView ? 'page' : undefined}
              onClick={() => dispatch(viewChanged(itemView))}
            >
              <Icon size={22} aria-hidden="true" />
              <span>{label}</span>
              {itemView === 'saved' && savedCount > 0 && (
                <span className="nav-count">{savedCount}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-note">
          <p>
            Your moments.
            <br />
            Your conversations.
          </p>
          <span>A little closer, every day.</span>
        </div>
        <footer className="sidebar-footer">Social Book © 2026</footer>
      </aside>
    </>
  );
}
