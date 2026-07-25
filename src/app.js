const express = require("express");
const { createProblemStore } = require("./problemStore");

function createApp(options = {}) {
  const app = express();
  const store = options.store || createProblemStore();

  app.use(express.json());

  app.get("/", (req, res) => {
    res.json({
      name: "CP Problem Journal API",
      status: "running",
      endpoints: ["/problems", "/stats"]
    });
  });

  app.get("/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/problems", (req, res) => {
    const problems = store.listProblems(req.query);
    res.json(problems);
  });

  app.post("/problems", (req, res, next) => {
    try {
      const problem = store.createProblem(req.body);
      res.status(201).json(problem);
    } catch (error) {
      next(error);
    }
  });

  app.get("/problems/:id", (req, res) => {
    const id = Number(req.params.id);
    const problem = Number.isInteger(id) ? store.getProblem(id) : null;

    if (!problem) {
      return res.status(404).json({ error: "Problem not found" });
    }

    res.json(problem);
  });

  app.put("/problems/:id", (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const problem = Number.isInteger(id) ? store.replaceProblem(id, req.body) : null;

      if (!problem) {
        return res.status(404).json({ error: "Problem not found" });
      }

      res.json(problem);
    } catch (error) {
      next(error);
    }
  });

  app.patch("/problems/:id", (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const problem = Number.isInteger(id) ? store.updateProblem(id, req.body) : null;

      if (!problem) {
        return res.status(404).json({ error: "Problem not found" });
      }

      res.json(problem);
    } catch (error) {
      next(error);
    }
  });

  app.delete("/problems/:id", (req, res) => {
    const id = Number(req.params.id);
    const deleted = Number.isInteger(id) ? store.deleteProblem(id) : false;

    if (!deleted) {
      return res.status(404).json({ error: "Problem not found" });
    }

    res.status(204).send();
  });

  app.get("/stats", (req, res) => {
    res.json(store.getStats());
  });

  app.use((req, res) => {
    res.status(404).json({ error: "Route not found" });
  });

  app.use((error, req, res, next) => {
    if (error.statusCode === 400) {
      return res.status(400).json({
        error: error.message,
        details: error.details || []
      });
    }

    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

module.exports = { createApp };
