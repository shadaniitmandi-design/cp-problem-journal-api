# CP Problem Journal REST API

A beginner-friendly REST API for tracking competitive programming practice across LeetCode, Codeforces, CodeChef, AtCoder, and other platforms.

The project demonstrates clean REST fundamentals: resources, HTTP methods, status codes, JSON request bodies, validation, filtering, persistence, and tests.

## Tech Stack

- Node.js
- Express
- JSON file storage
- Node test runner

## Features

- Create, read, update, and delete solved problems
- Filter problems by platform, difficulty, tag, or revision status
- Validate incoming JSON bodies
- Persist data in `data/problems.json`
- Return clean error responses
- Generate practice stats with `/stats`
- Includes automated API tests

## Getting Started

Install dependencies:

```bash
npm install
```

Start the server:

```bash
npm start
```

The API runs at:

```txt
http://localhost:3000
```

For development with auto-restart:

```bash
npm run dev
```

Run tests:

```bash
npm test
```

## API Endpoints

### Health Check

```txt
GET /
GET /health
```

### List Problems

```txt
GET /problems
```

Optional filters:

```txt
GET /problems?platform=leetcode
GET /problems?difficulty=easy
GET /problems?tag=stack
GET /problems?revision_needed=true
```

### Create Problem

```txt
POST /problems
```

Example:

```bash
curl -X POST http://localhost:3000/problems \
  -H "Content-Type: application/json" \
  -d '{"title":"Valid Parentheses","platform":"leetcode","difficulty":"easy","tags":["stack"],"revision_needed":true}'
```

Successful response:

```txt
201 Created
```

```json
{
  "id": 4,
  "title": "Valid Parentheses",
  "platform": "leetcode",
  "difficulty": "easy",
  "tags": ["stack"],
  "revision_needed": true,
  "notes": "",
  "solved_date": "2026-07-26",
  "created_at": "2026-07-26T00:00:00.000Z"
}
```

### Get One Problem

```txt
GET /problems/1
```

If the problem does not exist:

```txt
404 Not Found
```

```json
{
  "error": "Problem not found"
}
```

### Replace A Problem

```txt
PUT /problems/1
```

Use `PUT` when sending the full replacement object.

```json
{
  "title": "Two Sum",
  "platform": "leetcode",
  "difficulty": "easy",
  "tags": ["array", "hashmap"],
  "revision_needed": false,
  "notes": "Solved using hashmap.",
  "solved_date": "2026-07-26"
}
```

### Update Part Of A Problem

```txt
PATCH /problems/1
```

Use `PATCH` when changing only a few fields.

```json
{
  "revision_needed": true
}
```

### Delete A Problem

```txt
DELETE /problems/1
```

Successful response:

```txt
204 No Content
```

### Stats

```txt
GET /stats
```

Example response:

```json
{
  "total": 3,
  "revision_needed": 1,
  "by_platform": {
    "leetcode": 3
  },
  "by_difficulty": {
    "easy": 3
  },
  "by_tag": {
    "array": 1,
    "hashmap": 1,
    "binary search": 1,
    "stack": 1
  }
}
```

## Validation Rules

- `title` is required.
- `platform` must be one of `leetcode`, `codeforces`, `codechef`, `atcoder`, or `other`.
- `difficulty` must be one of `easy`, `medium`, or `hard`.
- `tags` must be an array of strings.
- `revision_needed` must be a boolean.
- `solved_date` must use `YYYY-MM-DD` format.

## Resume Bullet

```txt
CP Problem Journal REST API | Node.js, Express, REST, JSON
Built a RESTful backend to track competitive programming practice with CRUD endpoints, validation, filtering, persistent JSON storage, stats APIs, and automated tests.
```
