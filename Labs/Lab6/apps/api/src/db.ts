import mongoose from 'mongoose';

/** Mongoose 8: promise API only, no legacy useNewUrlParser/useUnifiedTopology flags. */
export async function connectDb(uri: string): Promise<void> {
  await mongoose.connect(uri);
  console.error(`[db] connected to ${mongoose.connection.name}`);
}
