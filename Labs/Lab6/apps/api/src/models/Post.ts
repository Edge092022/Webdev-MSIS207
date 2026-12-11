import { Schema, model, type InferSchemaType } from 'mongoose';

const PostSchema = new Schema(
  {
    authorUid: { type: String, required: true, index: true },
    username: { type: String, required: true, trim: true },
    caption: { type: String, default: '', trim: true, maxlength: 2200 },
    mediaUrl: { type: String, required: true },
  },
  { timestamps: true },
);

// Feed query sorts newest first.
PostSchema.index({ createdAt: -1 });

export type PostDoc = InferSchemaType<typeof PostSchema>;
export const Post = model('Post', PostSchema);
