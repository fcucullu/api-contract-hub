export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'

export type FieldType = 'string' | 'number' | 'boolean' | 'object' | 'array'

export interface SchemaField {
  name: string
  type: FieldType
  required: boolean
  description?: string
  minLength?: number
  maxLength?: number
  minimum?: number
  maximum?: number
  pattern?: string
  enum?: string[]
  items?: SchemaField // For arrays
  properties?: SchemaField[] // For nested objects
}

export interface ContractSchema {
  fields: SchemaField[]
}

export interface InvalidCase {
  name: string
  description: string
  category: 'structural' | 'format' | 'edge'
  payload: Record<string, unknown>
  expectedError: string
}

export interface GeneratedTest {
  name: string
  description: string
  code: string
  framework: 'jest' | 'vitest' | 'mocha'
}

export interface EndpointWithSchemas {
  id: string
  method: HttpMethod
  path: string
  description?: string
  authRequired: boolean
  requestSchema: ContractSchema
  responseSchema: ContractSchema
}
