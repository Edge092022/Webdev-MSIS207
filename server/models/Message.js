import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, trim: true, maxlength: 100 },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    senderUid: { type: String, required: true, trim: true },
    senderName: { type: String, required: true, trim: true, maxlength: 100 },
    role: { type: String, enum: ['user', 'assistant', 'system'], default: 'user' },
  },
  { timestamps: true },
);

messageSchema.index({ roomId: 1, createdAt: 1, _id: 1 });

const Message = mongoose.models.Message || mongoose.model('Message', messageSchema);

export default Message;
