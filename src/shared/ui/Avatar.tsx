import type { User } from '../../features/social/model/types';

export function Avatar({
  user,
  size = 'medium',
  showStatus = false,
}: {
  user: User;
  size?: 'small' | 'medium' | 'large';
  showStatus?: boolean;
}) {
  const initials = user.name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('');
  return (
    <span
      className={`avatar avatar--${size} avatar--${user.avatar}`}
      aria-label={showStatus ? `${user.name}${user.online ? ', online' : ', offline'}` : user.name}
      role="img"
    >
      <span aria-hidden="true">{initials}</span>
      {showStatus && user.online && <span className="online-dot" aria-hidden="true" />}
    </span>
  );
}
