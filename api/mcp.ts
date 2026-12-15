import { readFileSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { z } from "zod";

const UI_URI = "ui://music-producer/v1.html";
const widgetHtml = readFileSync(new URL("../public/music-producer-widget.html", import.meta.url), "utf8");

function createServer() {
  const server = new McpServer({ name: "music-producer", version: "1.1.0" });

  registerAppResource(server, "music-producer-widget", UI_URI, {}, async () => ({
    contents: [{ uri: UI_URI, mimeType: RESOURCE_MIME_TYPE, text: widgetHtml,
      _meta: { ui: { prefersBorder: true } } }]
  }));

  const uiMeta = { ui: { resourceUri: UI_URI } };

  registerAppTool(server, "build_song_brief", {
    title: "Build Song Brief",
    description: "Структурує задум пісні та визначає, яких деталей бракує. Працюй по одному уточненню за раз.",
    inputSchema: {
      recipient: z.string().optional(), occasion: z.string().optional(), story: z.string().optional(),
      language: z.string().default("Українська"), verses: z.enum(["2", "3"]).default("2"),
      bridge: z.boolean().default(false), final: z.boolean().default(false),
      required_phrases: z.string().optional(), genre: z.string().optional(), mood: z.string().optional(), vocal: z.string().optional()
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: false
    },
    _meta: uiMeta
  }, async (args) => {
    const missing: string[] = [];
    if (!args.recipient) missing.push("Для кого ця пісня?");
    if (!args.occasion) missing.push("З якої нагоди?");
    if (!args.story) missing.push("Яка історія або головна ідея?");
    if (!args.required_phrases) missing.push("Які слова або назви обов'язково включити?");
    return { content: [{ type: "text", text: JSON.stringify({
      task: "song_brief", brief: args, missing_details: missing,
      next_step: missing.length ? "Постав лише одне найважливіше уточнювальне запитання. Не повторюй відоме."
        : "Запропонуй жанр або підбери його за темою, потім створи 10 різних назв."
    }, null, 2) }] };
  });

  registerAppTool(server, "generate_song_lyrics", {
    title: "Generate Song Lyrics",
    description: "Передає творчі вимоги для написання оригінального тексту пісні у форматі SUNO.",
    inputSchema: {
      brief: z.string(), title: z.string().optional(), genre: z.string().optional(),
      structure: z.string().optional(), required_phrases: z.string().optional(), draft_feedback: z.string().optional()
    }, annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: false
    },
    _meta: uiMeta
  }, async (args) => ({ content: [{ type: "text", text: JSON.stringify({
    task: "write_original_song", inputs: args,
    instructions: ["Напиши оригінальний текст мовою з брифу; спочатку без наголосів.",
      "SUNO tags: [Verse 1], [Chorus], [Verse 2], [Verse 3], [Bridge], [Final] — лише за погодженою структурою.",
      "Зазвичай секції мають чотири рядки, якщо не просили інакше.",
      "Рими природні, чіткі та співучі; обов'язкові фрази збережи.",
      "Не вигадуй факти, імена чи події; не копіюй існуючі пісні.",
      "Після тексту запропонуй правки, потім окремо наголоси."]
  }, null, 2) }] }));

  registerAppTool(server, "add_stresses_and_chords", {
    title: "Add Stresses and Chords",
    description: "Готує погоджений текст з українськими наголосами та/або акордовою демо-розкладкою.",
    inputSchema: {
      lyrics: z.string(), output: z.enum(["stresses", "chords", "both"]).default("both"),
      genre: z.string().optional(), key: z.string().optional(), vocal_range: z.string().optional()
    }, annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: false
    },
    _meta: uiMeta
  }, async (args) => ({ content: [{ type: "text", text: JSON.stringify({
    task: "prepare_vocal_and_chord_demo", inputs: args,
    instructions: ["Наголоси став у кожному слові, де це потрібно: а́ е́ є́ и́ і́ ї́ о́ у́ ю́ я́. Не змінюй текст.",
      "Сумнівні наголоси у власних назвах уточни, не вгадуй.",
      "Для акордів використовуй два рядки: перший — акорди, другий — відповідний текст.",
      "Наприклад: Am      Em      F      C\\nТекст рядка пісні.",
      "Підбери узгоджену гармонію, зазнач тональність за потреби. Не додавай секцій."]
  }, null, 2) }] }));

  registerAppTool(server, "create_suno_prompt", {
    title: "Create SUNO Prompt",
    description: "Формує SUNO Style of Music prompt і словесну концепцію мелодії.",
    inputSchema: {
      brief: z.string(), approved_lyrics: z.string().optional(), genre: z.string().optional(),
      mood: z.string().optional(), vocal: z.string().optional(), instruments: z.string().optional(),
      tempo_bpm: z.number().int().min(50).max(200).optional(), language: z.string().default("English")
    }, annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: false
    },
    _meta: uiMeta
  }, async (args) => ({ content: [{ type: "text", text: JSON.stringify({
    task: "compose_suno_style_prompt", inputs: args,
    instructions: ["Створи конкретний SUNO Style of Music prompt, за замовчуванням англійською.",
      "Вкажи жанр, настрій, BPM, інструменти, вокал, подачу, бек-вокал і звукову естетику.",
      "Опиши динаміку секцій лише якщо вони є у затвердженій структурі.",
      "Окремо опиши рух мелодії у куплеті, підйом приспіву та фінал.",
      "Не використовуй імена артистів для імітації голосу чи стилю.",
      "Не стверджуй, що аудіо вже згенеровано."]
  }, null, 2) }] }));

  return server;
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") { res.status(405).json({ error: "Method not allowed" }); return; }
  const server = createServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => { void transport.close(); });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
}
