import Alert from "../models/Alert.js";
import Order from "../models/Order.js";
import Inventory from "../models/Inventory.js";
import Product from "../models/Product.js";
import Suggestion from "../models/Suggestion.js";
import { andFilter, escapeRx } from "../utils/scope.js";
import { upcomingFestival } from "../config/festivals.js";

const MODEL = () => process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
export const aiEnabled = () => !!process.env.GROQ_API_KEY;

// Grok (xAI) uses the OpenAI-compatible chat completions API

async function callGrok(body) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("GROQ_API_KEY is missing from environment");
  }

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: MODEL(),
      temperature: 0.2,
      max_tokens: 1200,
      ...body,
    }),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    console.error("Groq API Error:", res.status, data);
    throw new Error(data.error?.message || "Groq API request failed");
  }

  return data;
}

/* ---------- Rule-based briefing (works with no API key) ---------- */
export async function briefing(user) {
  const alerts = await Alert.find(andFilter(user, { open: true }))
    .sort({ severity: 1 })
    .lean();
  const states = new Map();
  for (const a of alerts) {
    const s = states.get(a.state) || {
      state: a.state,
      critical: 0,
      high: 0,
      medium: 0,
      products: new Map(),
    };
    s[a.severity]++;
    s.products.set(a.productName, (s.products.get(a.productName) || 0) + 1);
    states.set(a.state, s);
  }
  const byState = [...states.values()]
    .map((s) => ({
      state: s.state,
      critical: s.critical,
      high: s.high,
      medium: s.medium,
      total: s.critical + s.high + s.medium,
      topProducts: [...s.products.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([n, c]) => `${n} (${c} stores)`),
    }))
    .sort((a, b) => b.critical - a.critical || b.total - a.total);
  const out = {
    generatedAt: new Date(),
    totals: {
      critical: alerts.filter((a) => a.severity === "critical").length,
      high: alerts.filter((a) => a.severity === "high").length,
      medium: alerts.filter((a) => a.severity === "medium").length,
    },
    byState,
    pendingSuggestions: await Suggestion.countDocuments(
      andFilter(user, { status: "pending" }),
    ),
    festival: upcomingFestival(),
  };
  return out;
}

export function briefingText(b) {
  if (!b.byState.length) return "No open stock alerts right now.";
  const lines = [
    `Open alerts: ${b.totals.critical} stock-outs, ${b.totals.high} low-stock, ${b.totals.medium} running-out-soon forecasts.`,
  ];
  for (const s of b.byState.slice(0, 5))
    lines.push(
      `${s.state}: ${s.critical} stock-outs, ${s.high} low. Most affected: ${s.topProducts.join(", ")}.`,
    );
  if (b.festival)
    lines.push(
      `${b.festival.name} is in ${b.festival.inDays} days; demand forecasts include a ${b.festival.boost}x boost.`,
    );
  lines.push(
    `${b.pendingSuggestions} suggested actions are waiting for approval.`,
  );
  return lines.join("\n");
}

// Optional: let Grok turn the numbers into a short written briefing
export async function narrative(b) {
  if (!aiEnabled() || !b.byState.length) return null;
  try {
    const data = await callGrok({
      max_tokens: 600,
      messages: [
        {
          role: "system",
          content:
            "You write a short daily stock briefing for the admin of an Indian puja-samagri retail chain. Use only the numbers given. Max 120 words. Start with the most urgent region. End with one recommended next step. Plain text, no markdown.",
        },
        { role: "user", content: JSON.stringify(b) },
      ],
    });
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}

/* ---------- Tools the chat assistant may call (read-only, scoped to the user) ---------- */
const TOOLS = [
  {
    name: "get_low_stock",
    description:
      "List open stock alerts (stock-outs, low stock, running-out-soon forecasts). Optionally limit to one state.",
    input_schema: {
      type: "object",
      properties: { state: { type: "string" }, limit: { type: "integer" } },
    },
  },
  {
    name: "get_sales_summary",
    description:
      "Revenue and order counts by state, plus top products, for the last N days (default 30).",
    input_schema: {
      type: "object",
      properties: { state: { type: "string" }, days: { type: "integer" } },
    },
  },
  {
    name: "get_pending_suggestions",
    description:
      "List suggested stock transfers and reorders that are waiting for human approval.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "get_product_stock",
    description:
      "Total stock of a product in each state. Matches product names by text.",
    input_schema: {
      type: "object",
      properties: { product_name: { type: "string" } },
      required: ["product_name"],
    },
  },
];

const GROK_TOOLS = TOOLS.map((t) => ({
  type: "function",
  function: {
    name: t.name,
    description: t.description,
    parameters: t.input_schema,
  },
}));

async function runTool(name, input = {}, user) {
  if (name === "get_low_stock") {
    const rows = await Alert.find(
      andFilter(user, { open: true }, input.state && { state: input.state }),
    )
      .sort({ severity: 1 })
      .lean();
    return {
      total: rows.length,
      shown: rows.slice(0, Math.min(input.limit || 25, 40)).map((a) => ({
        store: a.storeName,
        state: a.state,
        product: a.productName,
        quantity: a.quantity,
        severity: a.severity,
        daysLeft: a.daysLeft,
      })),
    };
  }
  if (name === "get_sales_summary") {
    const since = new Date(Date.now() - (input.days || 30) * 864e5);
    const match = andFilter(
      user,
      { createdAt: { $gte: since }, status: { $ne: "Cancelled" } },
      input.state && { state: input.state },
    );
    const [byState, top] = await Promise.all([
      Order.aggregate([
        { $match: match },
        {
          $group: {
            _id: "$state",
            revenue: { $sum: "$total" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { revenue: -1 } },
      ]),
      Order.aggregate([
        { $match: match },
        { $unwind: "$items" },
        { $group: { _id: "$items.name", units: { $sum: "$items.qty" } } },
        { $sort: { units: -1 } },
        { $limit: 8 },
      ]),
    ]);
    return { days: input.days || 30, byState, topProducts: top };
  }
  if (name === "get_pending_suggestions") {
    const rows = await Suggestion.find(andFilter(user, { status: "pending" }))
      .limit(30)
      .lean();
    return rows.map((s) => ({
      type: s.type,
      product: s.productName,
      forStore: s.storeName,
      state: s.state,
      from: s.fromStoreName,
      qty: s.qty,
    }));
  }
  if (name === "get_product_stock") {
    const ids = await Product.distinct("_id", {
      name: new RegExp(escapeRx(input.product_name || ""), "i"),
    });
    if (!ids.length) return { message: "No product matches that name" };
    return Inventory.aggregate([
      { $match: andFilter(user, { product: { $in: ids } }) },
      {
        $group: {
          _id: { state: "$state", product: "$product" },
          units: { $sum: "$quantity" },
          lowStores: {
            $sum: { $cond: [{ $lte: ["$quantity", "$reorderLevel"] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: "products",
          localField: "_id.product",
          foreignField: "_id",
          as: "p",
        },
      },
      {
        $project: {
          _id: 0,
          state: "$_id.state",
          product: { $arrayElemAt: ["$p.name", 0] },
          units: 1,
          lowStores: 1,
        },
      },
      { $sort: { units: 1 } },
    ]);
  }
  return { error: "Unknown tool" };
}

export async function chat(user, message, history = []) {
  if (!aiEnabled()) {
    const b = await briefing(user);
    return {
      mode: "rules",
      reply: `The AI assistant is not switched on (no XAI_API_KEY on the server), so here is the rule-based briefing instead:\n\n${briefingText(b)}`,
    };
  }
  const scopeText =
    user.role === "super_admin"
      ? "all of India"
      : user.role === "regional_manager"
        ? `these states: ${(user.states || []).join(", ")}`
        : "a single store";
  const system = `You are the operations assistant for "Pooja Bhandar", a chain of puja-samagri stores across India. You help ${user.name} (${user.role}), whose data scope is ${scopeText}.
Use the tools to look up real numbers; never invent figures. You can only read data. You cannot move stock or place orders: when an action makes sense, tell the admin to review it under "Alerts & AI" and press Approve. Be concise. Answer in the language the admin writes in (English or Hinglish is fine).`;

  const messages = [
    { role: "system", content: system },
    ...history
      .filter(
        (m) =>
          ["user", "assistant"].includes(m.role) &&
          typeof m.content === "string",
      )
      .slice(-10),
    { role: "user", content: message },
  ];
  for (let step = 0; step < 6; step++) {
    const data = await callGrok({
      messages,
      tools: GROK_TOOLS,
      tool_choice: "auto",
    });
    const msg = data.choices?.[0]?.message;
    if (!msg) break;
    if (!msg.tool_calls?.length)
      return {
        mode: "ai",
        reply: (msg.content || "").trim() || "I could not find an answer.",
      };
    messages.push({
      role: "assistant",
      content: msg.content || "",
      tool_calls: msg.tool_calls,
    });
    for (const call of msg.tool_calls) {
      let out,
        input = {};
      try {
        input = JSON.parse(call.function.arguments || "{}");
      } catch {
        /* use empty input */
      }
      try {
        out = await runTool(call.function.name, input, user);
      } catch (e) {
        out = { error: e.message };
      }
      messages.push({
        role: "tool",
        tool_call_id: call.id,
        content: JSON.stringify(out).slice(0, 12000),
      });
    }
  }
  return {
    mode: "ai",
    reply:
      "That question needed too many steps. Please ask something narrower.",
  };
}
