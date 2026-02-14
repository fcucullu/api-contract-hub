'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Plus, Trash2, Play, Download, FileCode, AlertTriangle } from 'lucide-react'

interface Endpoint {
  id: string
  method: string
  path: string
  description: string | null
  authRequired: boolean
  requestSchema: string
  responseSchema: string
}

interface Project {
  id: string
  name: string
  description: string | null
  endpoints: Endpoint[]
}

const METHOD_COLORS: Record<string, string> = {
  GET: 'bg-green-100 text-green-800',
  POST: 'bg-blue-100 text-blue-800',
  PUT: 'bg-yellow-100 text-yellow-800',
  DELETE: 'bg-red-100 text-red-800',
  PATCH: 'bg-purple-100 text-purple-800',
}

export default function ProjectPage() {
  const params = useParams()
  const projectId = params.id as string

  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [showEndpointModal, setShowEndpointModal] = useState(false)
  const [selectedEndpoint, setSelectedEndpoint] = useState<Endpoint | null>(null)
  const [generatedOutput, setGeneratedOutput] = useState<{ type: string; content: string } | null>(null)

  const [newEndpoint, setNewEndpoint] = useState({
    method: 'GET',
    path: '',
    description: '',
    authRequired: false,
  })

  useEffect(() => {
    fetchProject()
  }, [projectId])

  const fetchProject = async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}`)
      const data = await res.json()
      setProject(data)
    } catch (error) {
      console.error('Error fetching project:', error)
    } finally {
      setLoading(false)
    }
  }

  const createEndpoint = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch(`/api/projects/${projectId}/endpoints`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEndpoint),
      })
      if (res.ok) {
        setShowEndpointModal(false)
        setNewEndpoint({ method: 'GET', path: '', description: '', authRequired: false })
        fetchProject()
      }
    } catch (error) {
      console.error('Error creating endpoint:', error)
    }
  }

  const deleteEndpoint = async (id: string) => {
    if (!confirm('Delete this endpoint?')) return
    try {
      await fetch(`/api/endpoints/${id}`, { method: 'DELETE' })
      fetchProject()
      if (selectedEndpoint?.id === id) setSelectedEndpoint(null)
    } catch (error) {
      console.error('Error deleting endpoint:', error)
    }
  }

  const generateTests = async (endpointId: string) => {
    try {
      const res = await fetch(`/api/endpoints/${endpointId}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'tests', framework: 'jest' }),
      })
      const data = await res.json()
      setGeneratedOutput({ type: 'tests', content: data.testFile })
    } catch (error) {
      console.error('Error generating tests:', error)
    }
  }

  const generateInvalidCases = async (endpointId: string) => {
    try {
      const res = await fetch(`/api/endpoints/${endpointId}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'invalid-cases' }),
      })
      const data = await res.json()
      setGeneratedOutput({ type: 'invalid-cases', content: JSON.stringify(data.cases, null, 2) })
    } catch (error) {
      console.error('Error generating invalid cases:', error)
    }
  }

  const downloadOpenAPI = async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
      const data = await res.json()
      const blob = new Blob([JSON.stringify(data.spec, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = data.filename
      a.click()
    } catch (error) {
      console.error('Error generating OpenAPI:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!project) {
    return <div>Project not found</div>
  }

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft size={18} /> Back to Projects
        </Link>
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{project.name}</h1>
            <p className="mt-1 text-gray-600">{project.description || 'No description'}</p>
          </div>
          <button
            onClick={downloadOpenAPI}
            className="flex items-center gap-2 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200"
          >
            <Download size={18} /> OpenAPI Spec
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Endpoints List */}
        <div className="col-span-1 bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-gray-900">Endpoints</h2>
            <button
              onClick={() => setShowEndpointModal(true)}
              className="p-1 text-primary-600 hover:bg-primary-50 rounded"
            >
              <Plus size={20} />
            </button>
          </div>
          
          {project.endpoints.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4">No endpoints yet</p>
          ) : (
            <div className="space-y-2">
              {project.endpoints.map((endpoint) => (
                <div
                  key={endpoint.id}
                  onClick={() => setSelectedEndpoint(endpoint)}
                  className={`p-3 rounded-lg cursor-pointer border transition-colors ${
                    selectedEndpoint?.id === endpoint.id
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-transparent hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 text-xs font-medium rounded ${METHOD_COLORS[endpoint.method]}`}>
                        {endpoint.method}
                      </span>
                      <span className="text-sm font-mono text-gray-700">{endpoint.path}</span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteEndpoint(endpoint.id)
                      }}
                      className="p-1 text-gray-400 hover:text-red-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Endpoint Detail / Schema Editor */}
        <div className="col-span-2">
          {selectedEndpoint ? (
            <EndpointDetail
              endpoint={selectedEndpoint}
              onUpdate={fetchProject}
              onGenerateTests={() => generateTests(selectedEndpoint.id)}
              onGenerateInvalid={() => generateInvalidCases(selectedEndpoint.id)}
            />
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 p-8 text-center text-gray-500">
              Select an endpoint to view and edit its contract
            </div>
          )}

          {/* Generated Output */}
          {generatedOutput && (
            <div className="mt-4 bg-white rounded-lg border border-gray-200 p-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-semibold text-gray-900">
                  {generatedOutput.type === 'tests' ? 'Generated Tests' : 'Invalid Cases'}
                </h3>
                <button
                  onClick={() => setGeneratedOutput(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>
              <pre className="text-sm text-gray-100 overflow-auto max-h-96">
                <code>{generatedOutput.content}</code>
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* Create Endpoint Modal */}
      {showEndpointModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Add Endpoint</h2>
            <form onSubmit={createEndpoint}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Method</label>
                <select
                  value={newEndpoint.method}
                  onChange={(e) => setNewEndpoint({ ...newEndpoint, method: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                >
                  <option>GET</option>
                  <option>POST</option>
                  <option>PUT</option>
                  <option>DELETE</option>
                  <option>PATCH</option>
                </select>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Path</label>
                <input
                  type="text"
                  value={newEndpoint.path}
                  onChange={(e) => setNewEndpoint({ ...newEndpoint, path: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="/api/users"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <input
                  type="text"
                  value={newEndpoint.description}
                  onChange={(e) => setNewEndpoint({ ...newEndpoint, description: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="Create a new user"
                />
              </div>
              <div className="mb-6 flex items-center gap-2">
                <input
                  type="checkbox"
                  id="authRequired"
                  checked={newEndpoint.authRequired}
                  onChange={(e) => setNewEndpoint({ ...newEndpoint, authRequired: e.target.checked })}
                  className="rounded"
                />
                <label htmlFor="authRequired" className="text-sm text-gray-700">
                  Requires Authentication
                </label>
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowEndpointModal(false)}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// Endpoint Detail Component
function EndpointDetail({
  endpoint,
  onUpdate,
  onGenerateTests,
  onGenerateInvalid,
}: {
  endpoint: Endpoint
  onUpdate: () => void
  onGenerateTests: () => void
  onGenerateInvalid: () => void
}) {
  const [requestSchema, setRequestSchema] = useState('')
  const [responseSchema, setResponseSchema] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    // Parse and format the schemas for display
    try {
      const req = JSON.parse(endpoint.requestSchema || '{"fields":[]}')
      setRequestSchema(JSON.stringify(req, null, 2))
    } catch {
      setRequestSchema('{"fields":[]}')
    }
    try {
      const res = JSON.parse(endpoint.responseSchema || '{"fields":[]}')
      setResponseSchema(JSON.stringify(res, null, 2))
    } catch {
      setResponseSchema('{"fields":[]}')
    }
  }, [endpoint])

  const saveSchemas = async () => {
    setSaving(true)
    try {
      const res = await fetch(`/api/endpoints/${endpoint.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestSchema: JSON.parse(requestSchema),
          responseSchema: JSON.parse(responseSchema),
        }),
      })
      if (res.ok) onUpdate()
    } catch (error) {
      console.error('Error saving schemas:', error)
      alert('Invalid JSON schema')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <span className={`px-2 py-1 text-sm font-medium rounded ${METHOD_COLORS[endpoint.method]}`}>
            {endpoint.method}
          </span>
          <span className="font-mono text-lg">{endpoint.path}</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onGenerateInvalid}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-yellow-50 text-yellow-700 rounded-lg hover:bg-yellow-100"
          >
            <AlertTriangle size={16} /> Invalid Cases
          </button>
          <button
            onClick={onGenerateTests}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-green-50 text-green-700 rounded-lg hover:bg-green-100"
          >
            <FileCode size={16} /> Generate Tests
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Request Schema
          </label>
          <textarea
            value={requestSchema}
            onChange={(e) => setRequestSchema(e.target.value)}
            className="w-full h-64 font-mono text-sm border border-gray-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder='{"fields": []}'
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Response Schema
          </label>
          <textarea
            value={responseSchema}
            onChange={(e) => setResponseSchema(e.target.value)}
            className="w-full h-64 font-mono text-sm border border-gray-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder='{"fields": []}'
          />
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        <button
          onClick={saveSchemas}
          disabled={saving}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Schemas'}
        </button>
      </div>

      <div className="mt-4 p-3 bg-gray-50 rounded-lg">
        <h4 className="text-sm font-medium text-gray-700 mb-2">Schema Format</h4>
        <pre className="text-xs text-gray-600">
{`{
  "fields": [
    {
      "name": "email",
      "type": "string",      // string|number|boolean|array|object
      "required": true,
      "minLength": 5,
      "maxLength": 100,
      "pattern": "^[\\\\w]+@[\\\\w]+\\\\.[\\\\w]+$"
    }
  ]
}`}
        </pre>
      </div>
    </div>
  )
}
