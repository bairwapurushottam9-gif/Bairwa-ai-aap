require("dotenv").config();

const http = require("http");
const fs = require("fs");
const path = require("path");
const OpenAI = require("openai");

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL || "https://openrouter.ai/api/v1"
});

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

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

    req.on("data", chunk => body += chunk);

    req.on("end", async () => {
      try {
        const data = JSON.parse(body);
        const message = String(data.message || "").trim();

        if (!message) {
          res.writeHead(400);
          return res.end(JSON.stringify({
            error: "सवाल खाली है।"
          }));
        }

        const response = await client.chat.completions.create({
          model: process.env.OPENAI_MODEL || "openai/gpt-oss-20b",
          messages: [
            {
              role: "system",
              content: "तुम Bairwa AI हो। सरल और स्वाभाविक हिंदी में जवाब दो। यूजर जिस भाषा में सवाल करे, उसी भाषा में जवाब दो।"
            },
            {
              role: "user",
              content: message
            }
          ],
          max_tokens: 1024
        });

        res.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
          reply: response.choices[0].message.content
        }));

      } catch (error) {
        console.error("AI request failed:", error.status, error.message);

        res.writeHead(500, {
          "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
          error: "AI से जवाब नहीं मिला।",
          reply: "माफ़ कीजिए, अभी AI से संपर्क नहीं हो पाया।"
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
  console.log("Port:", PORT);
});
