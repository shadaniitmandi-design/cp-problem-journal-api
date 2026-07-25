const fs = require("node:fs");
const path = require("node:path");

const DEFAULT_DATA_FILE = path.join(__dirname, "..", "data", "problems.json");

const VALID_DIFFICULTIES = new Set(["easy", "medium", "hard"]);
const VALID_PLATFORMS = new Set(["leetcode", "codeforces", "codechef", "atcoder", "other"]);

function createProblemStore(dataFile = DEFAULT_DATA_FILE) {
  ensureDataFile(dataFile);

  function readProblems() {
    const raw = fs.readFileSync(dataFile, "utf8");
    return JSON.parse(raw);
  }

  function writeProblems(problems) {
    fs.writeFileSync(dataFile, JSON.stringify(problems, null, 2) + "\n");
  }

  function listProblems(filters = {}) {
    let problems = readProblems();

    if (filters.platform) {
      const platform = String(filters.platform).toLowerCase();
      problems = problems.filter((problem) => problem.platform === platform);
    }

    if (filters.difficulty) {
      const difficulty = String(filters.difficulty).toLowerCase();
      problems = problems.filter((problem) => problem.difficulty === difficulty);
    }

    if (filters.tag) {
      const tag = String(filters.tag).toLowerCase();
      problems = problems.filter((problem) =>
        problem.tags.some((problemTag) => problemTag.toLowerCase() === tag)
      );
    }

    if (filters.revision_needed !== undefined) {
      const revisionNeeded = String(filters.revision_needed).toLowerCase() === "true";
      problems = problems.filter((problem) => problem.revision_needed === revisionNeeded);
    }

    return problems;
  }

  function getProblem(id) {
    return readProblems().find((problem) => problem.id === id) || null;
  }

  function createProblem(input) {
    const problems = readProblems();
    const problemData = validateProblemInput(input);
    const nextId = problems.length === 0 ? 1 : Math.max(...problems.map((problem) => problem.id)) + 1;
    const newProblem = {
      id: nextId,
      ...problemData,
      created_at: new Date().toISOString()
    };

    problems.push(newProblem);
    writeProblems(problems);
    return newProblem;
  }

  function replaceProblem(id, input) {
    const problems = readProblems();
    const index = problems.findIndex((problem) => problem.id === id);

    if (index === -1) {
      return null;
    }

    const problemData = validateProblemInput(input);
    const updatedProblem = {
      id,
      ...problemData,
      created_at: problems[index].created_at,
      updated_at: new Date().toISOString()
    };

    problems[index] = updatedProblem;
    writeProblems(problems);
    return updatedProblem;
  }

  function updateProblem(id, input) {
    const problems = readProblems();
    const index = problems.findIndex((problem) => problem.id === id);

    if (index === -1) {
      return null;
    }

    const updates = validateProblemInput(input, { partial: true });
    const updatedProblem = {
      ...problems[index],
      ...updates,
      id,
      updated_at: new Date().toISOString()
    };

    problems[index] = updatedProblem;
    writeProblems(problems);
    return updatedProblem;
  }

  function deleteProblem(id) {
    const problems = readProblems();
    const nextProblems = problems.filter((problem) => problem.id !== id);

    if (nextProblems.length === problems.length) {
      return false;
    }

    writeProblems(nextProblems);
    return true;
  }

  function getStats() {
    const problems = readProblems();

    return {
      total: problems.length,
      revision_needed: problems.filter((problem) => problem.revision_needed).length,
      by_platform: countBy(problems, "platform"),
      by_difficulty: countBy(problems, "difficulty"),
      by_tag: countTags(problems)
    };
  }

  return {
    listProblems,
    getProblem,
    createProblem,
    replaceProblem,
    updateProblem,
    deleteProblem,
    getStats
  };
}

function ensureDataFile(dataFile) {
  const directory = path.dirname(dataFile);

  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, { recursive: true });
  }

  if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, "[]\n");
  }
}

function validateProblemInput(input, options = {}) {
  const partial = options.partial === true;
  const errors = [];
  const cleaned = {};

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw validationError(["Request body must be a JSON object"]);
  }

  if (!partial || input.title !== undefined) {
    const title = cleanString(input.title);
    if (!title) {
      errors.push("title is required");
    } else {
      cleaned.title = title;
    }
  }

  if (!partial || input.platform !== undefined) {
    const platform = cleanString(input.platform).toLowerCase();
    if (!VALID_PLATFORMS.has(platform)) {
      errors.push("platform must be one of: leetcode, codeforces, codechef, atcoder, other");
    } else {
      cleaned.platform = platform;
    }
  }

  if (!partial || input.difficulty !== undefined) {
    const difficulty = cleanString(input.difficulty).toLowerCase();
    if (!VALID_DIFFICULTIES.has(difficulty)) {
      errors.push("difficulty must be one of: easy, medium, hard");
    } else {
      cleaned.difficulty = difficulty;
    }
  }

  if (!partial || input.tags !== undefined) {
    if (input.tags === undefined) {
      cleaned.tags = [];
    } else if (!Array.isArray(input.tags)) {
      errors.push("tags must be an array of strings");
    } else {
      cleaned.tags = input.tags
        .map((tag) => cleanString(tag).toLowerCase())
        .filter(Boolean);
    }
  }

  if (!partial || input.revision_needed !== undefined) {
    if (input.revision_needed === undefined) {
      cleaned.revision_needed = false;
    } else if (typeof input.revision_needed !== "boolean") {
      errors.push("revision_needed must be a boolean");
    } else {
      cleaned.revision_needed = input.revision_needed;
    }
  }

  if (!partial || input.notes !== undefined) {
    cleaned.notes = input.notes === undefined ? "" : cleanString(input.notes);
  }

  if (Object.prototype.hasOwnProperty.call(input, "solved_date")) {
    const solvedDate = cleanString(input.solved_date);
    if (solvedDate && !/^\d{4}-\d{2}-\d{2}$/.test(solvedDate)) {
      errors.push("solved_date must use YYYY-MM-DD format");
    } else if (solvedDate) {
      cleaned.solved_date = solvedDate;
    }
  } else if (!partial) {
    cleaned.solved_date = new Date().toISOString().slice(0, 10);
  }

  if (partial && Object.keys(cleaned).length === 0 && errors.length === 0) {
    errors.push("At least one valid field is required");
  }

  if (errors.length > 0) {
    throw validationError(errors);
  }

  return cleaned;
}

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function validationError(errors) {
  const error = new Error("Validation failed");
  error.statusCode = 400;
  error.details = errors;
  return error;
}

function countBy(items, key) {
  return items.reduce((counts, item) => {
    counts[item[key]] = (counts[item[key]] || 0) + 1;
    return counts;
  }, {});
}

function countTags(problems) {
  return problems.reduce((counts, problem) => {
    for (const tag of problem.tags) {
      counts[tag] = (counts[tag] || 0) + 1;
    }
    return counts;
  }, {});
}

module.exports = {
  createProblemStore,
  validateProblemInput,
  DEFAULT_DATA_FILE
};
