import { SchemaField, ContractSchema, InvalidCase } from '../types'

/**
 * Generates invalid test cases based on a contract schema
 */
export function generateInvalidCases(schema: ContractSchema): InvalidCase[] {
  const cases: InvalidCase[] = []
  const validPayload = generateValidPayload(schema)

  // 1. Structural cases
  cases.push(...generateStructuralCases(schema, validPayload))

  // 2. Type mismatch cases
  cases.push(...generateTypeMismatchCases(schema, validPayload))

  // 3. Edge cases
  cases.push(...generateEdgeCases(schema, validPayload))

  return cases
}

function generateValidPayload(schema: ContractSchema): Record<string, unknown> {
  const payload: Record<string, unknown> = {}
  
  for (const field of schema.fields) {
    payload[field.name] = generateValidValue(field)
  }
  
  return payload
}

function generateValidValue(field: SchemaField): unknown {
  switch (field.type) {
    case 'string':
      if (field.enum && field.enum.length > 0) return field.enum[0]
      return 'valid_string'
    case 'number':
      return field.minimum ?? 0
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

function generateStructuralCases(
  schema: ContractSchema, 
  validPayload: Record<string, unknown>
): InvalidCase[] {
  const cases: InvalidCase[] = []

  // Missing required fields
  for (const field of schema.fields) {
    if (field.required) {
      const payload = { ...validPayload }
      delete payload[field.name]
      
      cases.push({
        name: `missing_required_${field.name}`,
        description: `Request with missing required field: ${field.name}`,
        category: 'structural',
        payload,
        expectedError: `Missing required field: ${field.name}`
      })
    }
  }

  // Extra unexpected field
  cases.push({
    name: 'extra_unexpected_field',
    description: 'Request with unexpected extra field',
    category: 'structural',
    payload: { ...validPayload, _unexpected_field_xyz: 'should_not_be_here' },
    expectedError: 'Unexpected field: _unexpected_field_xyz'
  })

  // Null for non-nullable fields
  for (const field of schema.fields) {
    if (field.required) {
      cases.push({
        name: `null_${field.name}`,
        description: `Null value for required field: ${field.name}`,
        category: 'structural',
        payload: { ...validPayload, [field.name]: null },
        expectedError: `Field ${field.name} cannot be null`
      })
    }
  }

  return cases
}

function generateTypeMismatchCases(
  schema: ContractSchema,
  validPayload: Record<string, unknown>
): InvalidCase[] {
  const cases: InvalidCase[] = []

  for (const field of schema.fields) {
    const wrongTypes = getWrongTypes(field.type)
    
    for (const [typeName, wrongValue] of Object.entries(wrongTypes)) {
      cases.push({
        name: `wrong_type_${field.name}_${typeName}`,
        description: `${field.name} with wrong type: expected ${field.type}, got ${typeName}`,
        category: 'format',
        payload: { ...validPayload, [field.name]: wrongValue },
        expectedError: `Invalid type for ${field.name}: expected ${field.type}`
      })
    }
  }

  return cases
}

function getWrongTypes(correctType: string): Record<string, unknown> {
  const allTypes: Record<string, unknown> = {
    string: 'test_string',
    number: 12345,
    boolean: true,
    array: [1, 2, 3],
    object: { nested: 'object' }
  }

  const wrong: Record<string, unknown> = {}
  for (const [typeName, value] of Object.entries(allTypes)) {
    if (typeName !== correctType) {
      wrong[typeName] = value
    }
  }

  // Add special cases
  if (correctType === 'string') {
    wrong['boolean_as_string'] = 'true'
  }
  if (correctType === 'number') {
    wrong['string_number'] = '123'
  }

  return wrong
}

function generateEdgeCases(
  schema: ContractSchema,
  validPayload: Record<string, unknown>
): InvalidCase[] {
  const cases: InvalidCase[] = []

  for (const field of schema.fields) {
    // String edge cases
    if (field.type === 'string') {
      // Empty string
      cases.push({
        name: `empty_string_${field.name}`,
        description: `Empty string for ${field.name}`,
        category: 'edge',
        payload: { ...validPayload, [field.name]: '' },
        expectedError: `Field ${field.name} cannot be empty`
      })

      // Very long string
      if (field.maxLength) {
        cases.push({
          name: `too_long_${field.name}`,
          description: `String exceeding maxLength for ${field.name}`,
          category: 'edge',
          payload: { ...validPayload, [field.name]: 'x'.repeat(field.maxLength + 100) },
          expectedError: `Field ${field.name} exceeds maximum length`
        })
      }

      // Pattern violation
      if (field.pattern) {
        cases.push({
          name: `pattern_violation_${field.name}`,
          description: `Value not matching pattern for ${field.name}`,
          category: 'edge',
          payload: { ...validPayload, [field.name]: '!!!invalid_pattern!!!' },
          expectedError: `Field ${field.name} does not match required pattern`
        })
      }

      // Enum violation
      if (field.enum && field.enum.length > 0) {
        cases.push({
          name: `enum_violation_${field.name}`,
          description: `Value not in enum for ${field.name}`,
          category: 'edge',
          payload: { ...validPayload, [field.name]: '__invalid_enum_value__' },
          expectedError: `Field ${field.name} must be one of: ${field.enum.join(', ')}`
        })
      }
    }

    // Number edge cases
    if (field.type === 'number') {
      if (field.minimum !== undefined) {
        cases.push({
          name: `below_minimum_${field.name}`,
          description: `Number below minimum for ${field.name}`,
          category: 'edge',
          payload: { ...validPayload, [field.name]: field.minimum - 1 },
          expectedError: `Field ${field.name} must be >= ${field.minimum}`
        })
      }

      if (field.maximum !== undefined) {
        cases.push({
          name: `above_maximum_${field.name}`,
          description: `Number above maximum for ${field.name}`,
          category: 'edge',
          payload: { ...validPayload, [field.name]: field.maximum + 1 },
          expectedError: `Field ${field.name} must be <= ${field.maximum}`
        })
      }
    }

    // Array edge cases
    if (field.type === 'array') {
      cases.push({
        name: `empty_array_${field.name}`,
        description: `Empty array for ${field.name}`,
        category: 'edge',
        payload: { ...validPayload, [field.name]: [] },
        expectedError: `Field ${field.name} cannot be empty`
      })
    }
  }

  // Malformed JSON (represented as string that should be parsed)
  cases.push({
    name: 'malformed_json',
    description: 'Malformed JSON payload',
    category: 'edge',
    payload: { __raw__: '{invalid json' },
    expectedError: 'Invalid JSON payload'
  })

  return cases
}
