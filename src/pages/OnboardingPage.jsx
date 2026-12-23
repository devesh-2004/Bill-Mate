import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/contexts/AuthContext'
import { apiFetch } from '@/lib/api'

export default function OnboardingPage() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [isPending, setIsPending] = useState(false)

  if (loading) return null
  if (!user) return <Navigate to="/login" replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsPending(true)
    const fd = new FormData(e.currentTarget)
    try {
      const res = await apiFetch('/api/workspaces', {
        method: 'POST',
        body: JSON.stringify({
          name: fd.get('name'),
          slug: fd.get('slug'),
        }),
      })
      navigate(`/dashboard/${res.workspace.slug}`, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="absolute inset-0 z-0 pointer-events-none flex justify-center opacity-30 dark:opacity-40">
        <div className="absolute top-[20%] left-[20%] w-[40%] h-[40%] rounded-full bg-indigo-500/20 blur-[120px]" />
        <div className="absolute bottom-[20%] right-[20%] w-[30%] h-[50%] rounded-full bg-violet-600/10 blur-[120px]" />
      </div>

      <Card className="w-full max-w-md relative z-10 border-border/40 bg-background/60 backdrop-blur-xl shadow-2xl">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Welcome to BillMate</CardTitle>
          <CardDescription>Let's set up your first organization workspace.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Workspace Name</Label>
              <Input id="name" name="name" placeholder="Acme Corp" required disabled={isPending} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slug">Workspace Slug (URL)</Label>
              <div className="flex items-center">
                <span className="text-muted-foreground bg-muted px-3 py-2 rounded-l-md border border-r-0 border-input text-sm select-none">
                  billmate.com/
                </span>
                <Input
                  id="slug"
                  name="slug"
                  placeholder="acme-corp"
                  className="rounded-l-none"
                  required
                  pattern="[a-z0-9-]+"
                  title="Only lowercase letters, numbers, and hyphens"
                  disabled={isPending}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">This will be your dedicated workspace URL.</p>
            </div>

            {error && (
              <p className="text-sm font-medium text-red-500 bg-red-500/10 p-3 rounded-md border border-red-500/20">{error}</p>
            )}

            <Button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-[0_0_20px_rgba(79,70,229,0.4)]"
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Workspace'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
