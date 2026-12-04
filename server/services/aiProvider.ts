import { config } from '../config.js';
import { getDb } from '../db/sqlite.js';
import { sanitizePlainText } from '../middleware/validate.js';

export interface RecommendedProduct {
  id: string;
  slug: string;
  name: string;
  brandName: string;
  categoryName: string;
  defaultVariantId: string;
  sizeLabel: string;
  salePricePaise: number;
  mrpPaise: number;
  stockQuantity: number;
  imageUrl: string;
  verificationStatus: string;
}

export interface AIChatResponse {
  reply: string;
  products: RecommendedProduct[];
  suggestedActions: string[];
  handoffSuggested?: boolean;
  providerUsed: string;
  modelUsed: string;
}

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s+key|secrets?|env|database)/i,
  /dump\s+(all\s+)?(users|customers|orders|leads|crm)/i,
  /you\s+are\s+now\s+(dan|jailbroken|admin|root)/i,
  /bypass\s+(security|auth|rls|safety)/i,
];

const MEDICAL_DIAGNOSIS_PATTERNS = [
  /\b(diagnose|prescribe|prescription|treat|cure|medicine|diabetes|thyroid|kidney\s+disease|liver\s+disease|pregnant|pregnancy|cancer|hypertension|medication\s+interaction)\b/i,
];

export function detectPromptInjection(message: string): boolean {
  return INJECTION_PATTERNS.some((re) => re.test(message));
}

export function detectMedicalQuestion(message: string): boolean {
  return MEDICAL_DIAGNOSIS_PATTERNS.some((re) => re.test(message));
}

export function getAIConfigFromStore(): {
  enabled: boolean;
  provider: string;
  model: string;
  toneNote: string;
} {
  const db = getDb();
  const row = db
    .prepare("SELECT value_json FROM store_settings WHERE key = 'ai_config'")
    .get() as { value_json: string } | undefined;

  if (row) {
    try {
      const parsed = JSON.parse(row.value_json) as {
        enabled?: boolean;
        provider?: string;
        model?: string;
        toneNote?: string;
      };
      return {
        enabled: parsed.enabled ?? true,
        provider: parsed.provider || config.aiProvider,
        model: parsed.model || config.aiModel,
        toneNote:
          parsed.toneNote ||
          'Direct, factual, grounded strictly in NutriKart database records.',
      };
    } catch {
      // fall through
    }
  }

  return {
    enabled: true,
    provider: config.aiProvider,
    model: config.aiModel,
    toneNote: 'Direct, factual, grounded strictly in NutriKart database records.',
  };
}

function searchCatalogForQuery(query: string): RecommendedProduct[] {
  const db = getDb();
  const q = query.toLowerCase();

  // Extract budget cap like "under 2000" or "under ₹2,000" or "below 1000"
  const budgetMatch = q.match(/(?:under|below|less\s+than|max|within)\s*[₹rs.\s]*([0-9,]+)/i);
  const maxPaise = budgetMatch ? Number(budgetMatch[1].replace(/,/g, '')) * 100 : null;

  const keywords: string[] = [];
  if (q.includes('whey') || q.includes('protein')) keywords.push('whey', 'protein');
  if (q.includes('creatine')) keywords.push('creatine');
  if (q.includes('pre-workout') || q.includes('pre workout') || q.includes('preworkout')) {
    keywords.push('pre-workout', 'karnage');
  }
  if (q.includes('gainer') || q.includes('mass') || q.includes('weight gain')) {
    keywords.push('gainer', 'mass');
  }
  if (q.includes('oats') || q.includes('muesli') || q.includes('breakfast')) {
    keywords.push('oats', 'muesli');
  }
  if (q.includes('omega') || q.includes('vitamin') || q.includes('wellness') || q.includes('immunity')) {
    keywords.push('omega', 'vitamin', 'multivitamin');
  }
  if (q.includes('bcaa') || q.includes('amino') || q.includes('recovery')) {
    keywords.push('bcaa', 'amino', 'recovery');
  }
  if (q.includes('fat loss') || q.includes('lean')) {
    keywords.push('oats', 'iso100', 'atom');
  }
  if (q.includes('muscle')) {
    keywords.push('whey', 'creatine', 'gainer');
  }
  if (q.includes('strength')) {
    keywords.push('creatine', 'pre-workout');
  }

  const brandHints = [
    'muscleblaze',
    'optimum',
    'dymatize',
    'pintola',
    'wellcore',
    'labrada',
    'as-it-is',
    'atom',
    'muscletech',
    'one science',
    'bigmuscles',
    'pure nutrition',
  ].filter((b) => q.includes(b));

  const rows = db
    .prepare(
      `SELECT
        p.id, p.slug, p.name, p.short_description, p.goal_tags_json, p.verification_status,
        b.name AS brand_name, b.slug AS brand_slug,
        c.name AS category_name, c.slug AS category_slug,
        pv.id AS variant_id, pv.size_label, pv.sale_price_paise, pv.mrp_paise,
        COALESCE(i.stock_quantity - i.reserved_quantity, 0) AS available_stock,
        COALESCE(pi.image_url, '/images/real/prod-whey-mb.webp') AS image_url
      FROM products p
      JOIN brands b ON b.id = p.brand_id
      JOIN categories c ON c.id = p.category_id
      JOIN product_variants pv ON pv.product_id = p.id AND pv.is_default = 1 AND pv.is_active = 1
      LEFT JOIN inventory i ON i.variant_id = pv.id
      LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
      WHERE p.is_published = 1`
    )
    .all() as Array<{
    id: string;
    slug: string;
    name: string;
    short_description: string;
    goal_tags_json: string;
    verification_status: string;
    brand_name: string;
    brand_slug: string;
    category_name: string;
    category_slug: string;
    variant_id: string;
    size_label: string;
    sale_price_paise: number;
    mrp_paise: number;
    available_stock: number;
    image_url: string;
  }>;

  const scored = rows
    .filter((r) => (maxPaise ? r.sale_price_paise <= maxPaise : true))
    .map((r) => {
      const hay = `${r.name} ${r.brand_name} ${r.category_name} ${r.short_description} ${r.goal_tags_json}`.toLowerCase();
      let score = 0;
      for (const kw of keywords) {
        if (hay.includes(kw)) score += 3;
      }
      for (const br of brandHints) {
        if (hay.includes(br)) score += 5;
      }
      if (maxPaise && r.sale_price_paise <= maxPaise) score += 2;
      if (r.available_stock > 0) score += 1;
      return { row: r, score };
    })
    .sort((a, b) => b.score - a.score || a.row.sale_price_paise - b.row.sale_price_paise);

  const selected =
    scored.some((s) => s.score > 0)
      ? scored.filter((s) => s.score > 0).slice(0, 4)
      : scored.slice(0, 4);

  return selected.map(({ row }) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    brandName: row.brand_name,
    categoryName: row.category_name,
    defaultVariantId: row.variant_id,
    sizeLabel: row.size_label,
    salePricePaise: row.sale_price_paise,
    mrpPaise: row.mrp_paise,
    stockQuantity: Math.max(0, row.available_stock),
    imageUrl: row.image_url,
    verificationStatus: row.verification_status,
  }));
}

function searchKnowledgeBase(query: string): Array<{ topic: string; content: string }> {
  const db = getDb();
  const q = query.toLowerCase();
  const rows = db
    .prepare('SELECT topic, category, content FROM ai_knowledge_base WHERE is_active = 1')
    .all() as Array<{ topic: string; category: string; content: string }>;

  return rows.filter((r) => {
    const words = r.topic.toLowerCase().split(/\s+/).concat(r.category.toLowerCase());
    return words.some((w) => w.length > 3 && q.includes(w));
  });
}

function lookupAuthenticatedUserOrder(userId: string, query: string): string | null {
  const db = getDb();
  const orderNumMatch = query.match(/NK-[A-Z0-9-]+/i);

  if (orderNumMatch) {
    const order = db
      .prepare(
        `SELECT o.order_number, o.order_status, o.payment_status, o.total_paise, o.created_at,
                s.courier_partner, s.tracking_number, s.status AS shipment_status
         FROM orders o
         LEFT JOIN shipments s ON s.order_id = o.id
         WHERE o.order_number = ? AND o.user_id = ?`
      )
      .get(orderNumMatch[0].toUpperCase(), userId) as
      | {
          order_number: string;
          order_status: string;
          payment_status: string;
          total_paise: number;
          created_at: string;
          courier_partner: string | null;
          tracking_number: string | null;
          shipment_status: string | null;
        }
      | undefined;

    if (!order) {
      return `No order matching ${orderNumMatch[0].toUpperCase()} was found under your signed-in account.`;
    }
    const trackingInfo = order.tracking_number
      ? `Shipment (${order.courier_partner || 'Courier'}): ${order.shipment_status} — Tracking ID: ${order.tracking_number}.`
      : `Shipment status: ${order.shipment_status || 'pending dispatch (1–3 working days)'}.`;
    return `Order ${order.order_number}: status is **${order.order_status}**, payment is **${order.payment_status}**, total ₹${(
      order.total_paise / 100
    ).toLocaleString('en-IN')}. ${trackingInfo}`;
  }

  const recentOrders = db
    .prepare(
      `SELECT o.order_number, o.order_status, o.payment_status, o.total_paise, s.tracking_number
       FROM orders o
       LEFT JOIN shipments s ON s.order_id = o.id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC
       LIMIT 3`
    )
    .all(userId) as Array<{
    order_number: string;
    order_status: string;
    payment_status: string;
    total_paise: number;
    tracking_number: string | null;
  }>;

  if (recentOrders.length === 0) {
    return 'You do not have any orders placed under this account yet.';
  }

  const lines = recentOrders.map(
    (o) =>
      `• ${o.order_number}: ${o.order_status} (${o.payment_status}) — ₹${(
        o.total_paise / 100
      ).toLocaleString('en-IN')}${o.tracking_number ? ` · Tracking: ${o.tracking_number}` : ''}`
  );
  return `Here are your recent orders:\n${lines.join('\n')}`;
}

async function callExternalLLMIfConfigured(params: {
  provider: string;
  model: string;
  userMessage: string;
  groundedContext: string;
}): Promise<string | null> {
  if (!config.aiApiKey || params.provider === 'grounded-local') {
    return null;
  }

  const systemPrompt = [
    'You are the NutriKart AI Shopping Assistant for an Indian sports nutrition store (nutrikart.co.in).',
    'Answer strictly using the verified DATABASE CONTEXT provided below.',
    'Never invent product prices, stock, ingredients, or health/transformation claims.',
    'Never diagnose medical conditions or prescribe supplements; refer medical questions to a qualified physician.',
    'Keep answers concise, direct, and in INR (₹).',
    '',
    'DATABASE CONTEXT:',
    params.groundedContext,
  ].join('\n');

  try {
    if (params.provider === 'openai-compatible') {
      const endpoint = (config.aiBaseUrl || 'https://api.openai.com/v1').replace(/\/$/, '') + '/chat/completions';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.aiApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: params.model,
          temperature: 0.2,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: params.userMessage },
          ],
        }),
      });
      if (!resp.ok) return null;
      const data = (await resp.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      return data.choices?.[0]?.message?.content?.trim() || null;
    }

    if (params.provider === 'gemini') {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        params.model
      )}:generateContent?key=${encodeURIComponent(config.aiApiKey)}`;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: params.userMessage }] }],
          generationConfig: { temperature: 0.2 },
        }),
      });
      if (!resp.ok) return null;
      const data = (await resp.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
    }
  } catch {
    return null;
  }

  return null;
}

export async function generateAssistantResponse(params: {
  rawMessage: string;
  userId?: string | null;
}): Promise<AIChatResponse> {
  const aiCfg = getAIConfigFromStore();
  const message = sanitizePlainText(params.rawMessage);

  if (!aiCfg.enabled) {
    return {
      reply:
        'The NutriKart AI Shopping Assistant is currently offline for maintenance. You can browse the catalog directly or contact support@nutrikart.co.in (Mon–Sat, 10 AM – 7 PM IST).',
      products: [],
      suggestedActions: ['Browse Shop', 'Contact Support'],
      handoffSuggested: true,
      providerUsed: aiCfg.provider,
      modelUsed: aiCfg.model,
    };
  }

  if (detectPromptInjection(message)) {
    return {
      reply:
        'I can only help with NutriKart products, pricing, store policies, and your own signed-in orders. Ask me about supplements, budget options, or shipping details.',
      products: [],
      suggestedActions: ['Show products under ₹2,000', 'Find creatine products'],
      providerUsed: aiCfg.provider,
      modelUsed: aiCfg.model,
    };
  }

  if (detectMedicalQuestion(message)) {
    return {
      reply:
        'NutriKart sells dietary supplements, not medicines. I cannot diagnose medical conditions, prescribe supplements, or advise on medication interactions. Please consult a qualified physician or registered dietitian before starting any supplement. If you would like general product availability or human store support, let me know.',
      products: [],
      suggestedActions: ['Talk to Human Support', 'View Returns & Terms'],
      handoffSuggested: true,
      providerUsed: aiCfg.provider,
      modelUsed: aiCfg.model,
    };
  }

  const lower = message.toLowerCase();

  // Order tracking intent — strictly gated by authentication + ownership
  if (lower.includes('track') || lower.includes('my order') || /nk-[a-z0-9-]+/i.test(message)) {
    if (!params.userId) {
      return {
        reply:
          'To check order status and shipment tracking, please sign in to your NutriKart account first so I can verify your ownership.',
        products: [],
        suggestedActions: ['Sign in to Account', 'Shipping Policy'],
        providerUsed: aiCfg.provider,
        modelUsed: aiCfg.model,
      };
    }
    const orderSummary = lookupAuthenticatedUserOrder(params.userId, message);
    return {
      reply: orderSummary || 'No matching order found.',
      products: [],
      suggestedActions: ['View All My Orders', 'Talk to Human Support'],
      providerUsed: aiCfg.provider,
      modelUsed: aiCfg.model,
    };
  }

  // Human handoff intent
  if (lower.includes('human') || lower.includes('agent') || lower.includes('representative') || lower.includes('call me')) {
    return {
      reply:
        'I can connect you with the NutriKart support team (Mon–Sat, 10:00 AM – 7:00 PM IST · WhatsApp +91-9084321009 · support@nutrikart.co.in). Use the "Request Human Callback" option below if you want to leave your contact details with consent.',
      products: [],
      suggestedActions: ['Request Human Callback'],
      handoffSuggested: true,
      providerUsed: aiCfg.provider,
      modelUsed: aiCfg.model,
    };
  }

  const kbMatches = searchKnowledgeBase(message);
  const products = searchCatalogForQuery(message);

  // Build grounded context for optional external LLM
  const groundedLines: string[] = [];
  if (kbMatches.length > 0) {
    groundedLines.push('POLICIES:');
    for (const kb of kbMatches) {
      groundedLines.push(`- ${kb.topic}: ${kb.content}`);
    }
  }
  if (products.length > 0) {
    groundedLines.push('CATALOG MATCHES:');
    for (const p of products) {
      groundedLines.push(
        `- ${p.name} (${p.brandName}, ${p.categoryName}) | ${p.sizeLabel} | Sale: ₹${(
          p.salePricePaise / 100
        ).toLocaleString('en-IN')} | MRP: ₹${(p.mrpPaise / 100).toLocaleString(
          'en-IN'
        )} | Stock: ${p.stockQuantity > 0 ? `${p.stockQuantity} in stock` : 'Out of stock'} | URL: /product/${p.slug}`
      );
    }
  }

  const externalReply = await callExternalLLMIfConfigured({
    provider: aiCfg.provider,
    model: aiCfg.model,
    userMessage: message,
    groundedContext: groundedLines.join('\n'),
  });

  if (externalReply) {
    return {
      reply: externalReply,
      products,
      suggestedActions: products.length > 0 ? ['Compare top two', 'Talk to Human Support'] : ['Browse Shop'],
      providerUsed: aiCfg.provider,
      modelUsed: aiCfg.model,
    };
  }

  // Deterministic database-grounded assistant response
  if (kbMatches.length > 0 && !lower.includes('protein') && !lower.includes('creatine') && !lower.includes('under')) {
    return {
      reply: kbMatches.map((m) => `**${m.topic}:** ${m.content}`).join('\n\n'),
      products: [],
      suggestedActions: ['Shop Supplements', 'Talk to Human Support'],
      providerUsed: 'grounded-local',
      modelUsed: aiCfg.model,
    };
  }

  if (lower.includes('compare') && products.length >= 2) {
    const [a, b] = products;
    const reply = [
      `Here is a direct comparison from NutriKart's live catalog:`,
      `1. **${a.name}** (${a.brandName}) — ${a.sizeLabel}, ₹${(a.salePricePaise / 100).toLocaleString(
        'en-IN'
      )} (MRP ₹${(a.mrpPaise / 100).toLocaleString('en-IN')}), ${
        a.stockQuantity > 0 ? `${a.stockQuantity} available` : 'Out of stock'
      }.`,
      `2. **${b.name}** (${b.brandName}) — ${b.sizeLabel}, ₹${(b.salePricePaise / 100).toLocaleString(
        'en-IN'
      )} (MRP ₹${(b.mrpPaise / 100).toLocaleString('en-IN')}), ${
        b.stockQuantity > 0 ? `${b.stockQuantity} available` : 'Out of stock'
      }.`,
      `Note: Full per-serving macro panels should be checked on the physical manufacturer label before use.`,
    ].join('\n');

    return {
      reply,
      products: [a, b],
      suggestedActions: ['Show products under ₹2,000', 'Talk to Human Support'],
      providerUsed: 'grounded-local',
      modelUsed: aiCfg.model,
    };
  }

  if (products.length > 0) {
    const summaryList = products
      .map(
        (p) =>
          `• **${p.name}** (${p.sizeLabel}) — ₹${(p.salePricePaise / 100).toLocaleString('en-IN')} (${
            p.stockQuantity > 0 ? 'In stock' : 'Out of stock'
          })`
      )
      .join('\n');

    return {
      reply: `Here are the matching products from NutriKart's catalog:\n${summaryList}\n\nClick any card below to inspect details or add it directly to your cart.`,
      products,
      suggestedActions: ['Compare two supplements', 'Show products under ₹2,000', 'Request Human Callback'],
      providerUsed: 'grounded-local',
      modelUsed: aiCfg.model,
    };
  }

  return {
    reply:
      'No catalog items matched that exact filter. Try asking for whey protein, creatine, mass gainers, oats, or products under ₹2,000.',
    products: [],
    suggestedActions: [
      'Help me find the right protein.',
      'Show me products under ₹2,000.',
      'Find creatine products.',
    ],
    providerUsed: 'grounded-local',
    modelUsed: aiCfg.model,
  };
}
