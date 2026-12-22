/** Демо-содержимое из скриншота Figma. Оно не записывается заново поверх сохранённой ленты. */
import type { Comment, Post } from './types';

export const samplePostText =
  'Сегодня было замечательное предложение пойти поужинать этим вечером. Главное, чтобы погода была преимущественно теплой.';

export const seedPosts: Post[] = [
  { id: 'post-1', text: samplePostText, createdAt: '2026-01-02T12:00:00.000Z' },
  { id: 'post-2', text: samplePostText, createdAt: '2026-01-01T12:00:00.000Z' },
];

// У каждого примера два комментария. Уникальность ID сохраняется между разными постами.
export const seedComments: Comment[] = seedPosts.flatMap((post) => [
  {
    id: `${post.id}-comment-1`,
    postId: post.id,
    text: 'Первый комментарий о выше сказанном посте ...',
    createdAt: '2026-01-03T12:00:00.000Z',
  },
  {
    id: `${post.id}-comment-2`,
    postId: post.id,
    text: 'Второй комментарий о выше сказанном посте ...',
    createdAt: '2026-01-03T12:01:00.000Z',
  },
]);
