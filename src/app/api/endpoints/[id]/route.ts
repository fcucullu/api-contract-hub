import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

// GET /api/endpoints/[id] - Get a single endpoint
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const endpoint = await prisma.endpoint.findUnique({
      where: { id: params.id },
    })

    if (!endpoint) {
      return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 })
    }

    return NextResponse.json({
      ...endpoint,
      requestSchema: JSON.parse(endpoint.requestSchema || '{"fields":[]}'),
      responseSchema: JSON.parse(endpoint.responseSchema || '{"fields":[]}'),
    })
  } catch (error) {
    console.error('Error fetching endpoint:', error)
    return NextResponse.json({ error: 'Failed to fetch endpoint' }, { status: 500 })
  }
}

// PUT /api/endpoints/[id] - Update an endpoint
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { method, path, description, authRequired, requestSchema, responseSchema } = body

    const endpoint = await prisma.endpoint.update({
      where: { id: params.id },
      data: {
        method,
        path,
        description,
        authRequired,
        requestSchema: requestSchema ? JSON.stringify(requestSchema) : undefined,
        responseSchema: responseSchema ? JSON.stringify(responseSchema) : undefined,
      },
    })

    return NextResponse.json(endpoint)
  } catch (error) {
    console.error('Error updating endpoint:', error)
    return NextResponse.json({ error: 'Failed to update endpoint' }, { status: 500 })
  }
}

// DELETE /api/endpoints/[id] - Delete an endpoint
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await prisma.endpoint.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting endpoint:', error)
    return NextResponse.json({ error: 'Failed to delete endpoint' }, { status: 500 })
  }
}
