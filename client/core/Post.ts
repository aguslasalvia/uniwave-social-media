// Posts per page returned by the API. A shorter page is the last one.
export const POSTS_PAGE_SIZE = 20;

export interface PostAuthor {
  id: string;
  username: string;
  fullName: string;
  university: string;
  avatar: string;
}

export interface Post {
  id: string;
  user: PostAuthor;
  content: string;
  imageUrl: string[];
  createdAt: number;
  privacy: string;
  likesCount: number;
  likedByMe: boolean;
  comments: number;
  cursor: string; // position in the list, used to ask for the next page
}

export interface CreatePostForm {
  content: string;
  image?: string;
  privacy: "public" | "friends" | "private";
}

export interface PostForm {
  content: string;
  imageUrl?: string;
  pickedImage?: string;
  privacy: "public" | "friends" | "private";
}

export interface Comment {
  id: string;
  user: PostAuthor;
  content: string;
  createdAt: number;
}

export interface CreateCommentForm {
  content: string;
}

export interface PostLike {
  id: string;
  postId: string;
  userId: string;
  createdAt: string;
}

export interface PostShare {
  id: string;
  postId: string;
  userId: string;
  createdAt: string;
}
