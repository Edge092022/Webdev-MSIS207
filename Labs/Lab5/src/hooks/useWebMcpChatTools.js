import { useEffect } from 'react';
import { z } from 'zod';
import { sendRoomMessage } from '../lib/api.js';

const toolName = 'sendSupportMessage';
const sendMessageSchema = z
  .object({
    text: z.string().trim().min(1).max(2000),
  })
  .strict();

const toolInputSchema = {
  type: 'object',
  properties: {
    text: {
      type: 'string',
      minLength: 1,
      maxLength: 2000,
      description: 'The support message to send to the community room.',
    },
  },
  required: ['text'],
  additionalProperties: false,
};

export function useWebMcpChatTools(roomId) {
  useEffect(() => {
    const mc = document.modelContext ?? navigator.modelContext;
    if (!mc) {
      return undefined;
    }
    if (typeof mc.registerTool !== 'function') {
      console.error('The available WebMCP context does not support registerTool().');
      return undefined;
    }

    const controller = new AbortController();
    const tool = {
      name: toolName,
      title: 'Send a support message',
      description: 'Ask the user before sending a message to the community room.',
      inputSchema: toolInputSchema,
      annotations: { readOnlyHint: false },
      async execute(params, client) {
        const { text } = sendMessageSchema.parse(params);

        if (typeof client?.requestUserInteraction === 'function') {
          const approved = await client.requestUserInteraction();
          if (approved === false) {
            throw new Error('The user declined to send the support message.');
          }
        } else {
          if (typeof window === 'undefined' || typeof window.confirm !== 'function') {
            throw new Error('User confirmation is unavailable; the message was not sent.');
          }
          const approved = window.confirm(
            `Send this support message to the community room?\n\n${text}`,
          );
          if (!approved) {
            throw new Error('The user declined to send the support message.');
          }
        }

        const message = await sendRoomMessage(roomId, text);
        return {
          sent: true,
          roomId: message.roomId,
          messageId: message._id,
          text: message.text,
          createdAt: message.createdAt,
        };
      },
    };

    try {
      Promise.resolve(mc.registerTool(tool, { signal: controller.signal })).catch((error) => {
        if (!controller.signal.aborted) {
          console.error('Could not register the sendSupportMessage WebMCP tool.', error);
        }
      });
    } catch (error) {
      console.error('Could not register the sendSupportMessage WebMCP tool.', error);
    }

    return () => {
      controller.abort();
      if (typeof mc.unregisterTool === 'function') {
        try {
          Promise.resolve(mc.unregisterTool(toolName)).catch((error) => {
            console.error('Could not unregister the sendSupportMessage WebMCP tool.', error);
          });
        } catch (error) {
          console.error('Could not unregister the sendSupportMessage WebMCP tool.', error);
        }
      }
    };
  }, [roomId]);
}
