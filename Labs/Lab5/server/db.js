import mongoose from 'mongoose';

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB Atlas.');
  }

  await mongoose.connect(uri);
  console.log('MongoDB connected.');

  const changeStream = mongoose.connection.watch([], { maxAwaitTimeMS: 1000 });
  try {
    await changeStream.hasNext();
    console.log('MongoDB Change Streams available.');
  } finally {
    await changeStream.close();
  }
}
