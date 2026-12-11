import { z } from 'zod';

/** A post as returned by the API and pushed over the Pusher `posts` channel. */
export const PostSchema = z.object({
  _id: z.string().min(1),
  authorUid: z.string().min(1),
  username: z.string().min(1),
  caption: z.string(),
  mediaUrl: z.url(),
  createdAt: z.iso.datetime(),
});

export type Post = z.infer<typeof PostSchema>;

export const PostListSchema = z.array(PostSchema);

/** Body for POST /api/v2/posts (metadata only, media is already uploaded). */
export const CreatePostInputSchema = z.object({
  caption: z.string().trim().max(2200),
  mediaUrl: z.url(),
});

export type CreatePostInput = z.infer<typeof CreatePostInputSchema>;
