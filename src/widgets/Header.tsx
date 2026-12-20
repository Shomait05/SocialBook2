import { BookOpen, Menu, Search, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { selectCurrentUser } from '../features/social/model/selectors';
import { mobileMenuToggled, queryChanged, viewChanged } from '../features/feed/model/uiSlice';
import { Avatar } from '../shared/ui/Avatar';
import { IconButton } from '../shared/ui/IconButton';

export function Header() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const query = useAppSelector((state) => state.ui.query);
  const mobileMenuOpen = useAppSelector((state) => state.ui.mobileMenuOpen);
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <IconButton
          label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
          className="mobile-menu-button"
          aria-expanded={mobileMenuOpen}
          aria-controls="main-navigation"
          onClick={() => dispatch(mobileMenuToggled())}
        >
          {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </IconButton>
        <a
          className="brand"
          href="#feed"
          onClick={() => dispatch(viewChanged('all'))}
          aria-label="Social Book home"
        >
          <BookOpen size={29} strokeWidth={2.5} />
          <span>
            Social<span className="brand__light">Book</span>
          </span>
        </a>
        <div className="search-box" role="search">
          <Search size={19} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search posts"
            placeholder="Search posts"
            value={query}
            onChange={(event) => dispatch(queryChanged(event.target.value))}
          />
          {query && (
            <IconButton label="Clear search" onClick={() => dispatch(queryChanged(''))}>
              <X size={16} />
            </IconButton>
          )}
        </div>
        <button
          type="button"
          className="header-profile"
          aria-label="Show my posts"
          onClick={() => dispatch(viewChanged('mine'))}
        >
          <Avatar user={user} showStatus />
          <span>{user.name.split(' ')[0]}</span>
        </button>
      </div>
    </header>
  );
}
