
require("dotenv").config();

const http = require("http");
const fs = require("fs");
const path = require("path");
const OpenAI = require("openai");

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL
});

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/") {
    const file = fs.readFileSync(
      path.join(__dirname, "public", "index.html")
    );

    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8"
    });

    return res.end(file);
  }

  if (req.method === "POST" && req.url === "/api/chat") {
    let body = "";

    req.on("data", chunk => {
      body += chunk;
    });

    req.on("end", async () => {
      try {
        const data = JSON.parse(body);
        const message = String(data.message || "").trim();

        if (!message) {
          res.writeHead(400, {
            "Content-Type": "application/json; charset=utf-8"
          });
          return res.end(JSON.stringify({
            error: "सवाल खाली है।"
          }));
        }

        if (!process.env.OPENAI_API_KEY) {
          throw new Error("API_KEY_MISSING");
        }

        const response = await client.chat.completions.create({
          model: "openai/gpt-oss-20b",

          messages: [
            {
              role: "system",
              content: "तुम Bairwa AI हो। सरल हिंदी में जवाब दो। इंटरनेट से मिली जानकारी का सार बताओ और अंत में स्रोतों के पूरे HTTPS लिंक अलग-अलग पंक्तियों में दो। स्रोत या लिंक खुद से मत बनाना।"
            },
            {
              role: "user",
              content: message
            }
          ],

          tools: [
            {
              type: "browser_search"
            }
          ],

          tool_choice: "auto",          reasoning_effort: "low",
          max_completion_tokens: 2048,
          stream: false
        });

        const reply = response.choices[0].message.content;

        res.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
          reply: reply || "जवाब नहीं मिला।"
        }));

      } catch (error) {
        console.error("AI request failed:", error.message);

        res.writeHead(500, {
          "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
          error: "AI से जवाब नहीं मिला। API Key, इंटरनेट या Search सुविधा जाँचें।"
        }));
      }
    });

    return;
  }

  res.writeHead(404);
  res.end("Not Found");
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
  console.log("BAIRWA AI is running!");
  console.log("Port: " + PORT);
});
