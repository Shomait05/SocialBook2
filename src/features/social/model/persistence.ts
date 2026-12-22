import { z } from 'zod';
import {
  COMMENT_MAX_LENGTH,
  MAX_COMMENTS,
  MAX_POSTS,
  POST_MAX_LENGTH,
  STORAGE_KEY,
} from '../../../shared/config';
import { commentsAdapter, initialSocialState, postsAdapter, type SocialState } from './socialSlice';

export type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;
const id = z.string().min(1).max(100);
const text = (limit: number) => z.string().trim().min(1).max(limit);
const snapshotSchema = z
  .object({
    version: z.literal(2),
    posts: z
      .array(z.object({ id, text: text(POST_MAX_LENGTH), createdAt: z.iso.datetime() }))
      .max(MAX_POSTS),
    comments: z
      .array(
        z.object({ id, postId: id, text: text(COMMENT_MAX_LENGTH), createdAt: z.iso.datetime() }),
      )
      .max(MAX_COMMENTS),
  })
  .superRefine((snapshot, context) => {
    const postIds = new Set(snapshot.posts.map((post) => post.id));
    const commentIds = new Set(snapshot.comments.map((comment) => comment.id));
    if (postIds.size !== snapshot.posts.length || commentIds.size !== snapshot.comments.length) {
      context.addIssue({ code: 'custom', message: 'Duplicate IDs' });
    }
    if (snapshot.comments.some((comment) => !postIds.has(comment.postId))) {
      context.addIssue({ code: 'custom', message: 'Orphan comment' });
    }
  });

export function serializeSocial(state: SocialState): string {
  return JSON.stringify({
    version: 2,
    posts: state.posts.ids.map((id) => state.posts.entities[id]),
    comments: state.comments.ids.map((id) => state.comments.entities[id]),
  });
}

export function deserializeSocial(raw: string): SocialState | null {
  try {
    if (raw.length > 10_000_000) return null;
    const result = snapshotSchema.safeParse(JSON.parse(raw));
    if (!result.success) return null;
    return {
      posts: postsAdapter.setAll(postsAdapter.getInitialState(), result.data.posts),
      comments: commentsAdapter.setAll(commentsAdapter.getInitialState(), result.data.comments),
    };
  } catch {
    return null;
  }
}

export function readSnapshot(storage: StoragePort | null): { social: SocialState; error: string } {
  const unavailable =
    'Хранилище браузера недоступно. Изменения сохранятся только до перезагрузки страницы.';
  if (!storage) return { social: initialSocialState, error: unavailable };
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) return { social: initialSocialState, error: '' };
    const social = deserializeSocial(raw);
    return social
      ? { social, error: '' }
      : {
          social: initialSocialState,
          error: 'Сохранённые данные повреждены. Загружены примеры из макета.',
        };
  } catch {
    return { social: initialSocialState, error: unavailable };
  }
}
