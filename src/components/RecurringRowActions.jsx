import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Pause, Play, Trash2 } from 'lucide-react'
import { apiFetch } from '@/lib/api'

export function RecurringRowActions({ id, status, workspaceSlug, onChanged }) {
  const [isPending, setIsPending] = useState(false)

  const toggle = async () => {
    setIsPending(true)
    try {
      await apiFetch(`/api/workspaces/${workspaceSlug}/recurring/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: status === 'active' ? 'paused' : 'active' }),
      })
      if (onChanged) await onChanged()
    } finally {
      setIsPending(false)
    }
  }

  const remove = async () => {
    if (!confirm('Delete this recurring schedule? Generated invoices are kept.')) return
    setIsPending(true)
    try {
      await apiFetch(`/api/workspaces/${workspaceSlug}/recurring/${id}`, { method: 'DELETE' })
      if (onChanged) await onChanged()
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="flex justify-end gap-1">
      {status !== 'cancelled' && (
        <Button
          variant="ghost"
          size="icon"
          disabled={isPending}
          onClick={toggle}
          title={status === 'active' ? 'Pause' : 'Resume'}
        >
          {status === 'active' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        disabled={isPending}
        onClick={remove}
        className="text-red-500 hover:text-red-600"
        title="Delete"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  )
}
