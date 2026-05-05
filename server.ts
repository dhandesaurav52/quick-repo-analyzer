import express, { Request, Response } from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { AnalyzerService } from "./src/server/services/analyzer.ts";
import { AnalyzeRequestSchema } from "./src/server/models/schemas.ts";

async function startServer() {
  const app = express();
  const PORT = 3000;
  const analyzerService = new AnalyzerService();

  app.use(express.json());

  // API Routes
  const analyzeHandler = async (req: Request, res: Response) => {
    try {
      const validated = AnalyzeRequestSchema.safeParse(req.body);
      if (!validated.success) {
        return res.status(400).json({ error: "Invalid request", details: validated.error.format() });
      }

      const result = await analyzerService.analyze(validated.data.repo_url);
      res.json(result);
    } catch (error: any) {
      const isPrivateRepoError = error.message.includes("private Repo");
      if (!isPrivateRepoError) {
        console.error("Analysis error:", error);
      }
      res.status(isPrivateRepoError ? 400 : 500).json({ 
        error: isPrivateRepoError ? "Private Repository" : "Failed to analyze repository", 
        message: error.message 
      });
    }
  };

  app.post("/analyze", analyzeHandler);
  app.post("/api/analyze", analyzeHandler);

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
