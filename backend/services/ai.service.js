const axios = require("axios");
const config = require("../config/env");
const { db } = require("../config/database");

const OLLAMA_BASE = process.env.OLLAMA_URL || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen3:4b";

// ─── POS Tool Implementations ──────────────────────────────────────────────

const posTools = {
  async get_summary() {
    const result = await db.query(`
      SELECT
        COALESCE(SUM(CASE WHEN DATE(created_at) = CURRENT_DATE THEN total_amount END), 0) AS today_revenue,
        COUNT(CASE WHEN DATE(created_at) = CURRENT_DATE THEN 1 END) AS today_sales_count,
        (SELECT COUNT(*) FROM products WHERE is_active = TRUE) AS total_products,
        (SELECT COUNT(*) FROM products WHERE stock_quantity < min_stock_threshold AND is_active = TRUE) AS low_stock_count,
        COALESCE(SUM(total_amount), 0) AS total_revenue,
        COALESCE(SUM(profit_amount), 0) AS total_profit
      FROM sales
    `);
    return result.rows[0];
  },

  async get_inventory(filter = "") {
    let query =
      "SELECT id, name, stock_quantity, price, cost_price, category, barcode, min_stock_threshold FROM products WHERE is_active = TRUE";
    const params = [];
    if (filter) {
      query += " AND (name ILIKE $1 OR category ILIKE $1)";
      params.push(`%${filter}%`);
    }
    query += " ORDER BY name ASC LIMIT 30";
    const result = await db.query(query, params);
    return result.rows;
  },

  async get_low_stock() {
    const result = await db.query(`
      SELECT id, name, stock_quantity, min_stock_threshold, price, category
      FROM products
      WHERE stock_quantity < min_stock_threshold AND is_active = TRUE
      ORDER BY stock_quantity ASC
    `);
    return result.rows;
  },

  async get_sales(limit = 10, days = 7) {
    const result = await db.query(
      `
      SELECT id, customer_name, customer_phone, total_amount, payment_mode, created_at
      FROM sales
      WHERE created_at >= NOW() - INTERVAL '${parseInt(days)} days'
      ORDER BY created_at DESC
      LIMIT $1
    `,
      [parseInt(limit)],
    );
    return result.rows;
  },

  async get_customers(limit = 10) {
    const result = await db.query(
      `
      SELECT customer_phone, customer_name,
             COUNT(*) AS total_purchases,
             SUM(total_amount) AS total_spent,
             MAX(created_at) AS last_purchase
      FROM sales
      WHERE customer_phone IS NOT NULL
      GROUP BY customer_phone, customer_name
      ORDER BY total_spent DESC
      LIMIT $1
    `,
      [parseInt(limit)],
    );
    return result.rows;
  },

  async search_products(query) {
    const result = await db.query(
      `SELECT id, name, stock_quantity, price, category, barcode
       FROM products
       WHERE (name ILIKE $1 OR barcode ILIKE $1) AND is_active = TRUE
       LIMIT 15`,
      [`%${query}%`],
    );
    return result.rows;
  },

  async update_stock(productName, qty, operation = "ADD") {
    const searchResult = await db.query(
      "SELECT * FROM products WHERE name ILIKE $1 AND is_active = TRUE LIMIT 1",
      [`%${productName}%`],
    );
    if (!searchResult.rows.length) {
      return { error: `Product "${productName}" not found` };
    }
    const product = searchResult.rows[0];
    const previousStock = parseFloat(product.stock_quantity);
    const changeAmount = parseFloat(qty);
    const newStock =
      operation === "ADD"
        ? previousStock + changeAmount
        : Math.max(0, previousStock - changeAmount);

    await db.query(
      "UPDATE products SET stock_quantity = $1, updated_at = NOW() WHERE id = $2",
      [newStock, product.id],
    );
    await db.query(
      `INSERT INTO stock_logs (product_id, change_amount, previous_stock, new_stock, reason)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        product.id,
        operation === "ADD" ? changeAmount : -changeAmount,
        previousStock,
        newStock,
        "AI_ADJUSTMENT",
      ],
    );
    return { product: product.name, previousStock, newStock, operation };
  },

  async get_top_products(limit = 5, days = 30) {
    const result = await db.query(
      `
      SELECT si.product_name, SUM(si.quantity) AS total_sold, SUM(si.total_price) AS total_revenue
      FROM sale_items si
      JOIN sales s ON s.id = si.sale_id
      WHERE s.created_at >= NOW() - INTERVAL '${parseInt(days)} days'
      GROUP BY si.product_name
      ORDER BY total_sold DESC
      LIMIT $1
    `,
      [parseInt(limit)],
    );
    return result.rows;
  },
};

// ─── Tool Dispatcher ────────────────────────────────────────────────────────

async function dispatchTool(toolName, argsStr) {
  try {
    let args = {};
    if (argsStr && argsStr.trim()) {
      // Try parsing as JSON first, then as simple key=value pairs
      try {
        args = JSON.parse(argsStr);
      } catch {
        // Simple positional — just pass as first arg
        args = { _raw: argsStr.trim() };
      }
    }

    switch (toolName) {
      case "get_summary":
        return await posTools.get_summary();
      case "get_inventory":
        return await posTools.get_inventory(args.filter || args._raw || "");
      case "get_low_stock":
        return await posTools.get_low_stock();
      case "get_sales":
        return await posTools.get_sales(args.limit || 10, args.days || 7);
      case "get_customers":
        return await posTools.get_customers(args.limit || 10);
      case "search_products":
        return await posTools.search_products(args.query || args._raw || "");
      case "update_stock":
        return await posTools.update_stock(
          args.product || args._raw || "",
          args.qty || 1,
          args.operation || "ADD",
        );
      case "get_top_products":
        return await posTools.get_top_products(
          args.limit || 5,
          args.days || 30,
        );
      default:
        return { error: `Unknown tool: ${toolName}` };
    }
  } catch (err) {
    console.error(`Tool error [${toolName}]:`, err.message);
    return { error: err.message };
  }
}

// ─── System Prompt ──────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are ZapOs AI, an intelligent POS (Point-of-Sale) admin assistant embedded in a retail management system. You help the store admin manage inventory, view sales, understand analytics, and control operations using natural language.

You have access to the following POS tools. To call a tool, output EXACTLY this format on its own line:
[TOOL: tool_name(args_as_json)]

Available tools:
- get_summary() — Today's revenue, total sales, low stock count, total revenue
- get_inventory({"filter": "optional name/category filter"}) — List products
- get_low_stock() — Show products below minimum stock threshold
- get_sales({"limit": 10, "days": 7}) — Recent sales transactions
- get_customers({"limit": 10}) — Top customers by spend
- search_products({"query": "product name or barcode"}) — Find specific products
- update_stock({"product": "name", "qty": 10, "operation": "ADD"}) — Add or remove stock (operation: ADD or REMOVE)
- get_top_products({"limit": 5, "days": 30}) — Best selling products

Rules:
1. Always call relevant tools to get real data before answering data questions
2. Present numbers in a clear, friendly format (use ₹ for currency, Indian numbering if large)
3. If asked to update stock, confirm what you did after the tool call
4. Keep responses concise but complete
5. If Ollama or tools fail, explain clearly what went wrong
6. You are a POS admin assistant — stay focused on retail/business topics
`;

// ─── Main Chat Function ─────────────────────────────────────────────────────

class AIService {
  static async chatWithPOS(userMessage, history = []) {
    // Build messages array
    const messages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...history.slice(-10), // Last 10 messages for context
      { role: "user", content: userMessage },
    ];

    const toolsUsed = [];
    let finalReply = "";

    // Agentic loop — allow up to 3 tool calls per response
    for (let round = 0; round < 3; round++) {
      let response;
      try {
        response = await axios.post(
          `${OLLAMA_BASE}/api/chat`,
          {
            model: OLLAMA_MODEL,
            messages,
            stream: false,
            options: { temperature: 0.3, num_predict: 1024 },
          },
          { timeout: 160000 },
        );
      } catch (err) {
        if (err.code === 'ECONNREFUSED' || err.code === 'ECONNRESET') {
          throw new Error('OLLAMA_OFFLINE');
        }
        if (err.response?.status === 404 || err.response?.data?.error?.includes('model')) {
          throw new Error('MODEL_NOT_FOUND');
        }
        if (err.code === 'ECONNABORTED' || err.message?.toLowerCase().includes('timeout')) {
          throw new Error('TIMEOUT');
        }
        throw err;
      }

      const assistantText = response.data.message?.content || "";
      messages.push({ role: "assistant", content: assistantText });

      // Check for tool calls
      const toolPattern = /\[TOOL:\s*(\w+)\(([^)]*)\)\]/g;
      let match;
      let hasToolCall = false;

      let processedText = assistantText;

      while ((match = toolPattern.exec(assistantText)) !== null) {
        hasToolCall = true;
        const [fullMatch, toolName, argsStr] = match;
        console.log(`🔧 AI calling tool: ${toolName}(${argsStr})`);

        const toolResult = await dispatchTool(toolName, argsStr);
        toolsUsed.push({ tool: toolName, result: toolResult });

        // Replace the tool call marker with a result summary
        processedText = processedText.replace(fullMatch, "");

        // Feed tool result back as a user message
        messages.push({
          role: "user",
          content: `[TOOL_RESULT: ${toolName}]\n${JSON.stringify(toolResult, null, 2)}`,
        });
      }

      if (!hasToolCall) {
        // Clean response — final answer
        finalReply = assistantText.replace(/\[TOOL:[^\]]+\]/g, "").trim();
        break;
      }

      // If we used a tool, loop to get the final response
    }

    if (!finalReply && toolsUsed.length) {
      // Get final response after tool results
      const finalResponse = await axios.post(
        `${OLLAMA_BASE}/api/chat`,
        {
          model: OLLAMA_MODEL,
          messages,
          stream: false,
          options: { temperature: 0.3 },
        },
        { timeout: 60000 },
      );
      finalReply = finalResponse.data.message?.content || "Done.";
    }

    return { reply: finalReply, toolsUsed };
  }

  // Legacy method kept intact
  static async extractStockUpdate(sentence) {
    try {
      const response = await axios.post(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          model: "google/gemini-2.0-flash-exp:free",
          messages: [
            {
              role: "user",
              content: `Extract from: "${sentence}". Return ONLY JSON: 
              {"action": "ADD"|"REMOVE", "quantity": number, "productName": "string", "price": number, "costPrice": number, "category": "string", "subcategory": "string", "unit": "string", "barcode": "string"}.`,
            },
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${config.openRouterApiKey}`,
            "Content-Type": "application/json",
          },
          timeout: 30000,
        },
      );

      const data = JSON.parse(
        response.data.choices[0].message.content.replace(/```json|```/g, ""),
      );

      if (!data.productName || !data.action) {
        throw new Error("INVALID_AI_RESPONSE");
      }

      return data;
    } catch (error) {
      console.error("AI Extraction error:", error.message);
      if (error.response?.status === 429) throw new Error("AI_RATE_LIMIT");
      throw error;
    }
  }
}

module.exports = AIService;
