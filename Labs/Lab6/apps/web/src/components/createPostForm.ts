import { z } from 'zod';

export const MAX_MEDIA_BYTES = 5 * 1024 * 1024;
export const ALLOWED_MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** Validates what the native FormData of the create-post form contains. */
export const CreatePostFormSchema = z.object({
  caption: z.string().trim().max(2200, 'Chú thích tối đa 2200 ký tự'),
  media: z
    .instanceof(File, { message: 'Hãy chọn một ảnh' })
    .refine((f) => f.size > 0, 'Hãy chọn một ảnh')
    .refine((f) => f.size <= MAX_MEDIA_BYTES, 'Ảnh phải nhỏ hơn hoặc bằng 5MB')
    .refine(
      (f) => (ALLOWED_MEDIA_TYPES as readonly string[]).includes(f.type),
      'Chỉ nhận ảnh JPEG, PNG hoặc WEBP',
    ),
});

export type CreatePostFormValues = z.infer<typeof CreatePostFormSchema>;

/** Read the form via native FormData — no manual state per field, no `form-data` package. */
export function readCreatePostForm(form: HTMLFormElement) {
  const data = new FormData(form);
  return CreatePostFormSchema.safeParse({
    caption: data.get('caption') ?? '',
    media: data.get('media'),
  });
}
