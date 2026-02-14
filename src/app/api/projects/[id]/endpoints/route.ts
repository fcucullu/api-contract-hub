import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

// GET /api/projects/[id]/endpoints - List all endpoints for a project
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const endpoints = await prisma.endpoint.findMany({
      where: { projectId: params.id },
      orderBy: { createdAt: 'asc' },
    })
    return NextResponse.json(endpoints)
  } catch (error) {
    console.error('Error fetching endpoints:', error)
    return NextResponse.json({ error: 'Failed to fetch endpoints' }, { status: 500 })
  }
}

// POST /api/projects/[id]/endpoints - Create a new endpoint
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { method, path, description, authRequired, requestSchema, responseSchema } = body

    if (!method || !path) {
      return NextResponse.json(
        { error: 'Method and path are required' },
        { status: 400 }
      )
    }

    const endpoint = await prisma.endpoint.create({
      data: {
        projectId: params.id,
        method,
        path,
        description: description || null,
        authRequired: authRequired || false,
        requestSchema: requestSchema ? JSON.stringify(requestSchema) : '{"fields":[]}',
        responseSchema: responseSchema ? JSON.stringify(responseSchema) : '{"fields":[]}',
      },
    })

    return NextResponse.json(endpoint, { status: 201 })
  } catch (error) {
    console.error('Error creating endpoint:', error)
    return NextResponse.json({ error: 'Failed to create endpoint' }, { status: 500 })
  }
}
