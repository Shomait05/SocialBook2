import { MessageCircle, Users } from 'lucide-react';
import { useAppSelector } from '../app/hooks';
import { selectAllUsers, selectCurrentUser } from '../features/social/model/selectors';
import { Avatar } from '../shared/ui/Avatar';

export function Community() {
  const users = useAppSelector(selectAllUsers);
  const currentUser = useAppSelector(selectCurrentUser);
  return (
    <aside className="right-sidebar" aria-label="Community">
      <section className="panel community-card">
        <div className="section-title">
          <h2>Our community</h2>
          <Users size={19} aria-hidden="true" />
        </div>
        <p>Good stories start with a conversation.</p>
        <div className="community-avatars">
          {users.map((user) => (
            <Avatar key={user.id} user={user} />
          ))}
        </div>
        <span className="secondary-text">A space to share and connect.</span>
      </section>
      <section className="panel contacts-card">
        <div className="section-title">
          <h2>Contacts</h2>
          <MessageCircle size={18} aria-hidden="true" />
        </div>
        <ul>
          {users
            .filter((user) => user.id !== currentUser.id)
            .map((user) => (
              <li key={user.id}>
                <Avatar user={user} showStatus />
                <span>
                  {user.name}
                  <small>{user.online ? 'Online' : 'Offline'}</small>
                </span>
              </li>
            ))}
        </ul>
      </section>
      <p className="local-data-note">Posts and comments are saved in this browser.</p>
    </aside>
  );
}
