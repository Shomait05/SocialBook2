export interface Post {
  id: string;
  text: string;
  createdAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  text: string;
  createdAt: string;
}
