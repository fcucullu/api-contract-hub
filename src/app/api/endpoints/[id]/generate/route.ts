import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { generateInvalidCases, generateTestFile, generateOpenAPISpec } from '@/lib/generators'
import { ContractSchema, EndpointWithSchemas, HttpMethod } from '@/lib/types'

// POST /api/endpoints/[id]/generate - Generate tests/invalid cases
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { type, framework = 'jest', baseUrl = 'http://localhost:3000' } = body

    const endpoint = await prisma.endpoint.findUnique({
      where: { id: params.id },
      include: { project: true },
    })

    if (!endpoint) {
      return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 })
    }

    const requestSchema: ContractSchema = JSON.parse(endpoint.requestSchema || '{"fields":[]}')
    const responseSchema: ContractSchema = JSON.parse(endpoint.responseSchema || '{"fields":[]}')

    const endpointWithSchemas: EndpointWithSchemas = {
      id: endpoint.id,
      method: endpoint.method as HttpMethod,
      path: endpoint.path,
      description: endpoint.description || undefined,
      authRequired: endpoint.authRequired,
      requestSchema,
      responseSchema,
    }

    switch (type) {
      case 'invalid-cases': {
        const cases = generateInvalidCases(requestSchema)
        return NextResponse.json({ cases })
      }

      case 'tests': {
        const testFile = generateTestFile(endpointWithSchemas, {
          framework,
          baseUrl,
          includeValidCases: true,
        })
        return NextResponse.json({ 
          testFile,
          filename: `${endpoint.method.toLowerCase()}-${endpoint.path.replace(/\//g, '-').slice(1)}.test.ts`
        })
      }

      case 'openapi': {
        const spec = generateOpenAPISpec(endpoint.project.name, [endpointWithSchemas])
        return NextResponse.json({ spec })
      }

      default:
        return NextResponse.json(
          { error: 'Invalid type. Use: invalid-cases, tests, or openapi' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Error generating:', error)
    return NextResponse.json({ error: 'Failed to generate' }, { status: 500 })
  }
}
