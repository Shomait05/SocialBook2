import { z } from 'zod';
import { COMMENT_MAX_LENGTH, POST_MAX_LENGTH, STORAGE_KEY } from '../../../shared/config';
import {
  commentsAdapter,
  initialSocialState,
  isValidImage,
  postsAdapter,
  type SocialState,
} from './socialSlice';

export type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;

const id = z.string().min(1).max(100);
const userIds = new Set(initialSocialState.users.ids);
const members = z
  .array(id)
  .max(userIds.size)
  .refine((ids) => new Set(ids).size === ids.length && ids.every((userId) => userIds.has(userId)));
const text = (limit: number) => z.string().trim().min(1).max(limit);
const postSchema = z.object({
  id,
  authorId: id.refine((value) => userIds.has(value)),
  text: text(POST_MAX_LENGTH),
  image: z.string().nullable().refine(isValidImage),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime().nullable(),
  likedBy: members,
  savedBy: members,
  baseLikes: z.number().int().min(0).max(1_000_000),
});
const commentSchema = z.object({
  id,
  postId: id,
  authorId: id.refine((value) => userIds.has(value)),
  text: text(COMMENT_MAX_LENGTH),
  createdAt: z.iso.datetime(),
  likedBy: members,
});
const snapshotSchema = z
  .object({
    version: z.literal(1),
    posts: z.array(postSchema).max(300),
    comments: z.array(commentSchema).max(1000),
  })
  .superRefine((snapshot, context) => {
    const postIds = new Set(snapshot.posts.map((post) => post.id));
    const commentIds = new Set(snapshot.comments.map((comment) => comment.id));
    if (postIds.size !== snapshot.posts.length || commentIds.size !== snapshot.comments.length) {
      context.addIssue({ code: 'custom', message: 'Duplicate entity IDs' });
    }
    if (snapshot.comments.some((comment) => !postIds.has(comment.postId))) {
      context.addIssue({ code: 'custom', message: 'Orphan comment' });
    }
  });

export function serializeSocial(state: SocialState): string {
  return JSON.stringify({
    version: 1,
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
      ...initialSocialState,
      posts: postsAdapter.setAll(postsAdapter.getInitialState(), result.data.posts),
      comments: commentsAdapter.setAll(commentsAdapter.getInitialState(), result.data.comments),
    };
  } catch {
    return null;
  }
}

export function readSnapshot(storage: StoragePort | null): { social: SocialState; error: string } {
  if (!storage)
    return {
      social: initialSocialState,
      error: 'Browser storage is unavailable. Changes will last for this session only.',
    };
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) return { social: initialSocialState, error: '' };
    const social = deserializeSocial(raw);
    return social
      ? { social, error: '' }
      : {
          social: initialSocialState,
          error: 'Saved data could not be restored. The demo feed has been loaded.',
        };
  } catch {
    return {
      social: initialSocialState,
      error: 'Browser storage is unavailable. Changes will last for this session only.',
    };
  }
}
