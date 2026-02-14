# 📋 API Contract Hub

> Collaborative API contract definition, validation, and test generation for FE/BE teams

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)

## 🎯 Problem

Frontend and Backend teams often work in parallel with ambiguous API contracts, leading to:
- Integration bugs discovered late
- Variables with wrong types, missing fields, or unexpected extras
- Incomplete tests
- Constant rework

## 💡 Solution

API Contract Hub lets teams:
- **Define API contracts** before writing code
- **Generate invalid test cases** automatically (structural, format, edge cases)
- **Generate unit tests** ready to copy-paste (Jest/Vitest/Mocha)
- **Export to OpenAPI** spec

## 🚀 Quick Start

```bash
# Clone the repo
git clone https://github.com/fcucullu/api-contract-hub.git
cd api-contract-hub

# Install dependencies
npm install

# Generate Prisma client
npm run db:generate

# Push database schema (creates SQLite DB)
npm run db:push

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## 📦 Features

### ✅ MVP (v0.1)

- [x] Project CRUD
- [x] Endpoint CRUD with method, path, description
- [x] Request/Response schema definition (JSON Schema simplified)
- [x] Auto-generate invalid test cases:
  - Missing required fields
  - Extra unexpected fields
  - Null values for non-nullable
  - Type mismatches (string vs number, etc.)
  - Edge cases (empty strings, too long, pattern violations)
- [x] Auto-generate unit tests (Jest format)
- [x] Export OpenAPI 3.0 spec

### 🔜 Roadmap

- [ ] Visual schema editor (drag & drop)
- [ ] Vitest/Mocha test generation
- [ ] Postman collection export
- [ ] Mock server generation
- [ ] Team collaboration (roles: Admin, FE, BE, Read-only)
- [ ] Contract diff/comparison view
- [ ] CI/CD integration

## 🏗 Tech Stack

| Layer | Tech |
|-------|------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Database | SQLite (dev) / PostgreSQL (prod) |
| ORM | Prisma |
| Styling | Tailwind CSS |

## 📁 Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── projects/        # Project CRUD
│   │   └── endpoints/       # Endpoint CRUD + generators
│   ├── projects/[id]/       # Project detail page
│   └── page.tsx             # Home (project list)
├── lib/
│   ├── db.ts                # Prisma client
│   ├── types.ts             # TypeScript types
│   ├── utils.ts             # Utilities
│   └── generators/
│       ├── invalid-cases.ts # Invalid case generator
│       └── test-generator.ts # Unit test generator
└── prisma/
    └── schema.prisma        # Database schema
```

## 📝 Schema Format

Define your request/response schemas as JSON:

```json
{
  "fields": [
    {
      "name": "email",
      "type": "string",
      "required": true,
      "minLength": 5,
      "maxLength": 100,
      "pattern": "^[\\w]+@[\\w]+\\.[\\w]+$"
    },
    {
      "name": "age",
      "type": "number",
      "required": false,
      "minimum": 0,
      "maximum": 150
    },
    {
      "name": "role",
      "type": "string",
      "required": true,
      "enum": ["admin", "user", "guest"]
    }
  ]
}
```

### Field Types

| Type | Validations |
|------|-------------|
| `string` | minLength, maxLength, pattern, enum |
| `number` | minimum, maximum |
| `boolean` | - |
| `array` | items (nested schema) |
| `object` | properties (nested fields) |

## 🧪 Generated Output Examples

### Invalid Cases

```json
[
  {
    "name": "missing_required_email",
    "description": "Request with missing required field: email",
    "category": "structural",
    "payload": { "password": "123456" },
    "expectedError": "Missing required field: email"
  },
  {
    "name": "wrong_type_email_number",
    "description": "email with wrong type: expected string, got number",
    "category": "format",
    "payload": { "email": 12345, "password": "123456" },
    "expectedError": "Invalid type for email: expected string"
  }
]
```

### Generated Tests

```typescript
describe('POST /auth/login', () => {
  it('should accept valid request', async () => {
    const payload = { "email": "test_value", "password": "test_value" }
    const response = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    expect(response.status).toBe(200)
  })

  it('should reject: Request with missing required field: email', async () => {
    const payload = { "password": "test_value" }
    const response = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    expect(response.status).toBe(400)
  })
})
```

## 🔧 Environment Variables

```env
# Database
DATABASE_URL="file:./dev.db"        # SQLite for development
# DATABASE_URL="postgresql://..."   # PostgreSQL for production
```

## 📄 License

MIT © Francisco Cucullu

---

Built with 🔷 by [Prime](https://github.com/fcucullu) + AI
