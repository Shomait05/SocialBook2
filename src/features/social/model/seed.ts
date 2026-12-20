import type { Comment, Post, User } from './types';

export const seedUsers: User[] = [
  { id: 'john', name: 'John Nicholson', handle: 'john.nicholson', avatar: 'john', online: true },
  { id: 'alison', name: 'Alison Parker', handle: 'alison.parker', avatar: 'alison', online: true },
  { id: 'jack', name: 'Jack Wilson', handle: 'jack.wilson', avatar: 'jack', online: true },
  { id: 'sarah', name: 'Sarah Johnson', handle: 'sarah.johnson', avatar: 'sarah', online: false },
];

// Demo content is independent of the UI; it is replaced by a validated local snapshot.
export const seedPosts: Post[] = [
  {
    id: 'post-1',
    authorId: 'john',
    text: 'A little time outside, a little fresh perspective. What is your favourite way to slow down after a busy week? 🌿',
    image: null,
    createdAt: '2026-12-20T08:30:00.000Z',
    updatedAt: null,
    likedBy: ['alison', 'sarah'],
    savedBy: [],
    baseLikes: 118,
  },
  {
    id: 'post-2',
    authorId: 'alison',
    text: 'The best part of a new project? The people you get to create it with. Sharing a little inspiration with this lovely community today. ✨',
    image: null,
    createdAt: '2026-12-19T13:15:00.000Z',
    updatedAt: null,
    likedBy: ['jack'],
    savedBy: [],
    baseLikes: 43,
  },
  {
    id: 'post-3',
    authorId: 'jack',
    text: 'Small moments, good company, and a camera to remember it all. Here is your reminder to make time for the things you enjoy. 📷',
    image: null,
    createdAt: '2026-12-18T10:00:00.000Z',
    updatedAt: null,
    likedBy: [],
    savedBy: [],
    baseLikes: 27,
  },
];

export const seedComments: Comment[] = [
  {
    id: 'comment-1',
    postId: 'post-1',
    authorId: 'alison',
    text: 'A long walk and a good cup of coffee. Always a good idea! ☕',
    createdAt: '2026-12-20T08:45:00.000Z',
    likedBy: [],
  },
  {
    id: 'comment-2',
    postId: 'post-1',
    authorId: 'jack',
    text: 'Could not agree more. A perfect way to spend the weekend.',
    createdAt: '2026-12-20T09:00:00.000Z',
    likedBy: ['john'],
  },
];
