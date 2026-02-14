import { EndpointWithSchemas, InvalidCase, GeneratedTest, ContractSchema, SchemaField } from '../types'
import { generateInvalidCases } from './invalid-cases'

type Framework = 'jest' | 'vitest' | 'mocha'

interface GeneratorOptions {
  framework: Framework
  baseUrl?: string
  includeValidCases?: boolean
}

/**
 * Generates unit tests for an endpoint
 */
export function generateTests(
  endpoint: EndpointWithSchemas,
  options: GeneratorOptions = { framework: 'jest' }
): GeneratedTest[] {
  const tests: GeneratedTest[] = []
  const { framework, baseUrl = 'http://localhost:3000', includeValidCases = true } = options

  // Generate valid request test
  if (includeValidCases) {
    tests.push(generateValidRequestTest(endpoint, framework, baseUrl))
  }

  // Generate invalid request tests
  const invalidCases = generateInvalidCases(endpoint.requestSchema)
  for (const invalidCase of invalidCases) {
    tests.push(generateInvalidRequestTest(endpoint, invalidCase, framework, baseUrl))
  }

  // Generate response validation test
  if (includeValidCases) {
    tests.push(generateResponseValidationTest(endpoint, framework, baseUrl))
  }

  return tests
}

/**
 * Generates a complete test file
 */
export function generateTestFile(
  endpoint: EndpointWithSchemas,
  options: GeneratorOptions = { framework: 'jest' }
): string {
  const tests = generateTests(endpoint, options)
  const { framework, baseUrl = 'http://localhost:3000' } = options

  const imports = getImports(framework)
  const testBlocks = tests.map(t => t.code).join('\n\n')

  return `${imports}

const BASE_URL = '${baseUrl}'

describe('${endpoint.method} ${endpoint.path}', () => {
${testBlocks}
})
`
}

function getImports(framework: Framework): string {
  switch (framework) {
    case 'jest':
      return `// Jest test file
// Run: npx jest ${'{filename}'}`
    case 'vitest':
      return `import { describe, it, expect } from 'vitest'
// Run: npx vitest run ${'{filename}'}`
    case 'mocha':
      return `const { expect } = require('chai')
// Run: npx mocha ${'{filename}'}`
    default:
      return ''
  }
}

function generateValidRequestTest(
  endpoint: EndpointWithSchemas,
  framework: Framework,
  baseUrl: string
): GeneratedTest {
  const validPayload = generateValidPayload(endpoint.requestSchema)
  const payloadStr = JSON.stringify(validPayload, null, 4)

  const code = `  it('should accept valid request', async () => {
    const payload = ${payloadStr}

    const response = await fetch(\`\${BASE_URL}${endpoint.path}\`, {
      method: '${endpoint.method}',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })

    expect(response.status).toBe(200)
  })`

  return {
    name: 'valid_request',
    description: 'Should accept a valid request',
    code,
    framework
  }
}

function generateInvalidRequestTest(
  endpoint: EndpointWithSchemas,
  invalidCase: InvalidCase,
  framework: Framework,
  baseUrl: string
): GeneratedTest {
  const payloadStr = JSON.stringify(invalidCase.payload, null, 4)

  const code = `  it('should reject: ${invalidCase.description}', async () => {
    const payload = ${payloadStr}

    const response = await fetch(\`\${BASE_URL}${endpoint.path}\`, {
      method: '${endpoint.method}',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })

    expect(response.status).toBe(400)
    const data = await response.json()
    expect(data.error).toBeDefined()
  })`

  return {
    name: invalidCase.name,
    description: invalidCase.description,
    code,
    framework
  }
}

function generateResponseValidationTest(
  endpoint: EndpointWithSchemas,
  framework: Framework,
  baseUrl: string
): GeneratedTest {
  const validPayload = generateValidPayload(endpoint.requestSchema)
  const payloadStr = JSON.stringify(validPayload, null, 4)
  const responseChecks = generateResponseChecks(endpoint.responseSchema)

  const code = `  it('should return response matching contract', async () => {
    const payload = ${payloadStr}

    const response = await fetch(\`\${BASE_URL}${endpoint.path}\`, {
      method: '${endpoint.method}',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })

    expect(response.status).toBe(200)
    const data = await response.json()
    
${responseChecks}
  })`

  return {
    name: 'response_validation',
    description: 'Should return response matching the contract schema',
    code,
    framework
  }
}

function generateValidPayload(schema: ContractSchema): Record<string, unknown> {
  const payload: Record<string, unknown> = {}
  
  for (const field of schema.fields) {
    if (field.required) {
      payload[field.name] = generateValidValue(field)
    }
  }
  
  return payload
}

function generateValidValue(field: SchemaField): unknown {
  switch (field.type) {
    case 'string':
      if (field.enum && field.enum.length > 0) return field.enum[0]
      if (field.pattern) return 'test@example.com' // Common pattern case
      return 'test_value'
    case 'number':
      return field.minimum ?? 1
    case 'boolean':
      return true
    case 'array':
      return field.items ? [generateValidValue(field.items)] : []
    case 'object':
      if (field.properties) {
        const obj: Record<string, unknown> = {}
        for (const prop of field.properties) {
          obj[prop.name] = generateValidValue(prop)
        }
        return obj
      }
      return {}
    default:
      return null
  }
}

function generateResponseChecks(schema: ContractSchema): string {
  const checks: string[] = []

  for (const field of schema.fields) {
    checks.push(`    // Validate ${field.name}`)
    if (field.required) {
      checks.push(`    expect(data.${field.name}).toBeDefined()`)
    }
    checks.push(`    expect(typeof data.${field.name}).toBe('${getJsType(field.type)}')`)
  }

  return checks.join('\n')
}

function getJsType(fieldType: string): string {
  switch (fieldType) {
    case 'string': return 'string'
    case 'number': return 'number'
    case 'boolean': return 'boolean'
    case 'array': return 'object' // typeof [] is 'object'
    case 'object': return 'object'
    default: return 'undefined'
  }
}

/**
 * Generates OpenAPI spec from endpoints
 */
export function generateOpenAPISpec(
  projectName: string,
  endpoints: EndpointWithSchemas[]
): object {
  const paths: Record<string, unknown> = {}

  for (const endpoint of endpoints) {
    const pathKey = endpoint.path
    const methodKey = endpoint.method.toLowerCase()

    if (!paths[pathKey]) {
      paths[pathKey] = {}
    }

    (paths[pathKey] as Record<string, unknown>)[methodKey] = {
      summary: endpoint.description || `${endpoint.method} ${endpoint.path}`,
      requestBody: endpoint.method !== 'GET' ? {
        required: true,
        content: {
          'application/json': {
            schema: schemaToOpenAPI(endpoint.requestSchema)
          }
        }
      } : undefined,
      responses: {
        '200': {
          description: 'Success',
          content: {
            'application/json': {
              schema: schemaToOpenAPI(endpoint.responseSchema)
            }
          }
        },
        '400': {
          description: 'Bad Request'
        }
      },
      security: endpoint.authRequired ? [{ bearerAuth: [] }] : []
    }
  }

  return {
    openapi: '3.0.0',
    info: {
      title: projectName,
      version: '1.0.0'
    },
    paths,
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer'
        }
      }
    }
  }
}

function schemaToOpenAPI(schema: ContractSchema): object {
  const properties: Record<string, unknown> = {}
  const required: string[] = []

  for (const field of schema.fields) {
    properties[field.name] = fieldToOpenAPI(field)
    if (field.required) {
      required.push(field.name)
    }
  }

  return {
    type: 'object',
    properties,
    required: required.length > 0 ? required : undefined
  }
}

function fieldToOpenAPI(field: SchemaField): object {
  const base: Record<string, unknown> = {
    type: field.type === 'array' ? 'array' : field.type
  }

  if (field.description) base.description = field.description
  if (field.enum) base.enum = field.enum
  if (field.minLength) base.minLength = field.minLength
  if (field.maxLength) base.maxLength = field.maxLength
  if (field.minimum) base.minimum = field.minimum
  if (field.maximum) base.maximum = field.maximum
  if (field.pattern) base.pattern = field.pattern

  if (field.type === 'array' && field.items) {
    base.items = fieldToOpenAPI(field.items)
  }

  if (field.type === 'object' && field.properties) {
    const props: Record<string, unknown> = {}
    for (const prop of field.properties) {
      props[prop.name] = fieldToOpenAPI(prop)
    }
    base.properties = props
  }

  return base
}
