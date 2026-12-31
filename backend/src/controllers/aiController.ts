import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { processAIChat } from '../services/aiService.js';

const chatSchema = z.object({
  message: z.string().min(1, 'Message is required'),
  history: z
    .array(
      z.object({
        role: z.string(),
        content: z.string(),
      })
    )
    .optional(),
});

export async function handleAIChat(req: AuthenticatedRequest, res: Response) {
  try {
    const { message, history } = chatSchema.parse(req.body);
    const result = await processAIChat(message, history || []);

    return sendSuccess(res, result);
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return sendError(res, 'VALIDATION_ERROR', error.errors[0]?.message || 'Invalid input', 400);
    }
    console.error('AI chat error:', error);
    return sendError(res, 'AI_ERROR', error.message || 'Failed to process AI request', 500);
  }
}
