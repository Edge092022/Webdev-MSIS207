import { rateLimit } from 'express-rate-limit';

// Rate limit cho endpoint read-only mà agent dùng (rules 1, 13.4): 100 request / phút / IP, quá thì 429.
// Con số này phải khớp với public/llms.txt. Đếm theo req.ip (đúng sau proxy nhờ trust proxy 1).
export const AGENT_RATE_LIMIT = Object.freeze({ windowMs: 60_000, limit: 100 });

export const agentReadLimiter = rateLimit({
  windowMs: AGENT_RATE_LIMIT.windowMs,
  limit: AGENT_RATE_LIMIT.limit,
  standardHeaders: 'draft-8', // header RateLimit / RateLimit-Policy cho agent biết quota
  legacyHeaders: false,
  // Trả JSON { error } như các lỗi khác của API (rules 5.6).
  handler: (_req, res, _next, options) => {
    res.status(options.statusCode).json({
      error: `Rate limit exceeded: ${AGENT_RATE_LIMIT.limit} requests per minute. Retry later.`,
    });
  },
});
