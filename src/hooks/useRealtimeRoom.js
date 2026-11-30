import { useEffect } from 'react';
import Pusher from 'pusher-js';
import { useAppDispatch } from '../context/AppProvider.jsx';

const pusherKey = import.meta.env.VITE_PUSHER_KEY;
const pusherCluster = import.meta.env.VITE_PUSHER_CLUSTER;

export function useRealtimeRoom(roomId) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!pusherKey || !pusherCluster) {
      console.error('Pusher requires VITE_PUSHER_KEY and VITE_PUSHER_CLUSTER.');
      return undefined;
    }

    const channelName = `room-${roomId}`;
    const pusher = new Pusher(pusherKey, { cluster: pusherCluster });
    const channel = pusher.subscribe(channelName);

    channel.bind('chat-message', (message) => {
      dispatch({ type: 'APPEND_MESSAGE', payload: message });
    });

    return () => {
      channel.unbind_all();
      pusher.unsubscribe(channelName);
      pusher.disconnect();
    };
  }, [roomId, dispatch]);
}
