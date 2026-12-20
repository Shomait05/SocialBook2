export interface User {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  online: boolean;
}

export interface Post {
  id: string;
  authorId: string;
  text: string;
  image: string | null;
  createdAt: string;
  updatedAt: string | null;
  likedBy: string[];
  savedBy: string[];
  baseLikes: number;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  text: string;
  createdAt: string;
  likedBy: string[];
}

export type FeedView = 'all' | 'saved' | 'mine';
export type SortOrder = 'newest' | 'oldest';
