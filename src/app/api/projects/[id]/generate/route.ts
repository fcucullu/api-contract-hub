import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { generateOpenAPISpec } from '@/lib/generators'
import { ContractSchema, EndpointWithSchemas, HttpMethod } from '@/lib/types'

// POST /api/projects/[id]/generate - Generate OpenAPI spec for entire project
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const project = await prisma.project.findUnique({
      where: { id: params.id },
      include: { endpoints: true },
    })

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }

    const endpoints: EndpointWithSchemas[] = project.endpoints.map((ep) => ({
      id: ep.id,
      method: ep.method as HttpMethod,
      path: ep.path,
      description: ep.description || undefined,
      authRequired: ep.authRequired,
      requestSchema: JSON.parse(ep.requestSchema || '{"fields":[]}') as ContractSchema,
      responseSchema: JSON.parse(ep.responseSchema || '{"fields":[]}') as ContractSchema,
    }))

    const spec = generateOpenAPISpec(project.name, endpoints)

    return NextResponse.json({
      spec,
      filename: `${project.name.toLowerCase().replace(/\s+/g, '-')}-openapi.json`,
    })
  } catch (error) {
    console.error('Error generating OpenAPI spec:', error)
    return NextResponse.json({ error: 'Failed to generate' }, { status: 500 })
  }
}
