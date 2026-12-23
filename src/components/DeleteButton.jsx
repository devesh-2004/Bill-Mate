import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function DeleteButton({ id, onDelete }) {
  const [isPending, setIsPending] = useState(false)

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this? This action cannot be undone.')) return
    setIsPending(true)
    try {
      await onDelete(id)
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Button variant="destructive" size="icon" onClick={handleDelete} disabled={isPending}>
      <Trash2 className="h-4 w-4" />
    </Button>
  )
}
