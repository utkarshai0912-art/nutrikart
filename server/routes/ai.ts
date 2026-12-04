import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/sqlite.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { isBotSubmission, sanitizePlainText, validateBody } from '../middleware/validate.js';
import { generateAssistantResponse } from '../services/aiProvider.js';

export const aiRouter = Router();

const aiLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  maxRequests: 40,
  keyPrefix: 'ai-chat',
});

aiRouter.post(
  '/chat',
  aiLimiter,
  validateBody(
    z.object({
      conversationId: z.string().optional(),
      sessionToken: z.string().min(4).max(100).optional(),
      message: z.string().min(1).max(1000),
      consentToLog: z.boolean().default(false),
    })
  ),
  async (req, res) => {
    const db = getDb();
    const sessionToken = req.body.sessionToken || crypto.randomUUID();
    let conversationId = req.body.conversationId || null;

    const assistant = await generateAssistantResponse({
      rawMessage: req.body.message,
      userId: req.user?.id ?? null,
    });

    if (req.body.consentToLog) {
      if (!conversationId) {
        conversationId = crypto.randomUUID();
        db.prepare(
          `INSERT INTO chat_conversations (id, user_id, session_token, consent_to_log, status)
           VALUES (?, ?, ?, 1, 'active')`
        ).run(conversationId, req.user?.id ?? null, sessionToken);
      }

      db.prepare(
        `INSERT INTO chat_messages (id, conversation_id, sender, content, recommended_product_ids_json)
         VALUES (?, ?, 'user', ?, '[]')`
      ).run(crypto.randomUUID(), conversationId, sanitizePlainText(req.body.message));

      db.prepare(
        `INSERT INTO chat_messages (id, conversation_id, sender, content, recommended_product_ids_json)
         VALUES (?, ?, 'assistant', ?, ?)`
      ).run(
        crypto.randomUUID(),
        conversationId,
        assistant.reply,
        JSON.stringify(assistant.products.map((p) => p.id))
      );

      db.prepare(`UPDATE chat_conversations SET updated_at = datetime('now') WHERE id = ?`).run(
        conversationId
      );
    }

    res.json({
      conversationId,
      sessionToken,
      ...assistant,
    });
  }
);

aiRouter.post(
  '/lead-capture',
  aiLimiter,
  validateBody(
    z.object({
      conversationId: z.string().optional(),
      fullName: z.string().min(2).max(100),
      email: z.string().email().max(160).optional(),
      phone: z.string().regex(/^[6-9]\d{9}$/).optional(),
      goalInterest: z.string().max(120).optional(),
      inquirySummary: z.string().min(3).max(1000),
      consentCaptured: z.literal(true, {
        errorMap: () => ({ message: 'Explicit customer consent is required before saving CRM lead.' }),
      }),
      requestHumanHandoff: z.boolean().default(true),
      website: z.string().max(200).optional(),
      formRenderedAt: z.number().optional(),
    })
  ),
  (req, res) => {
    const botReason = isBotSubmission(req.body);
    if (botReason) {
      res.status(400).json({ error: botReason });
      return;
    }
    if (!req.body.email && !req.body.phone) {
      res.status(400).json({ error: 'Provide an email or 10-digit mobile number.' });
      return;
    }

    const db = getDb();
    const leadId = crypto.randomUUID();

    db.exec('BEGIN');
    try {
      db.prepare(
        `INSERT INTO crm_leads (id, full_name, email, phone, source, stage, goal_interest, inquiry_summary, consent_captured)
         VALUES (?, ?, ?, ?, 'ai_chatbot', 'new', ?, ?, 1)`
      ).run(
        leadId,
        sanitizePlainText(req.body.fullName),
        req.body.email ? req.body.email.trim().toLowerCase() : null,
        req.body.phone ? req.body.phone.trim() : null,
        req.body.goalInterest ? sanitizePlainText(req.body.goalInterest) : null,
        sanitizePlainText(req.body.inquirySummary)
      );

      db.prepare(
        `INSERT INTO crm_activities (id, lead_id, activity_type, summary)
         VALUES (?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        leadId,
        req.body.requestHumanHandoff ? 'handoff_requested' : 'lead_created',
        req.body.requestHumanHandoff
          ? 'Customer requested human handoff via AI Shopping Assistant'
          : 'Consent-based lead captured via AI Shopping Assistant'
      );

      if (req.body.conversationId) {
        db.prepare(
          `UPDATE chat_conversations SET human_handoff_requested = ?, status = ?, updated_at = datetime('now') WHERE id = ?`
        ).run(
          req.body.requestHumanHandoff ? 1 : 0,
          req.body.requestHumanHandoff ? 'handed_off' : 'active',
          req.body.conversationId
        );
      }

      db.prepare(
        `INSERT INTO notifications (id, role_target, title, body)
         VALUES (?, 'crm_staff', ?, ?)`
      ).run(
        crypto.randomUUID(),
        'New AI Assistant Lead / Handoff',
        `${sanitizePlainText(req.body.fullName)} requested assistance: ${sanitizePlainText(
          req.body.inquirySummary
        ).slice(0, 120)}`
      );

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    res.status(201).json({
      ok: true,
      leadId,
      message: 'Your details have been shared with the NutriKart support team.',
    });
  }
);
