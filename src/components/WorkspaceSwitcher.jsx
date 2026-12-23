import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ChevronsUpDown, PlusCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

export function WorkspaceSwitcher({ workspaces, currentWorkspaceSlug }) {
  const navigate = useNavigate()

  const activeWorkspace = useMemo(() => {
    if (currentWorkspaceSlug) {
      return workspaces.find((w) => w.slug === currentWorkspaceSlug || w.id === currentWorkspaceSlug) || workspaces[0] || null
    }
    return workspaces[0] || null
  }, [workspaces, currentWorkspaceSlug])

  const handleSelect = (workspace) => {
    localStorage.setItem('workspace_id', workspace.id)
    navigate(`/dashboard/${workspace.slug}`)
  }

  if (!activeWorkspace) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-label="Select a workspace"
          className={cn('w-full justify-between px-4 py-2 border-0 bg-transparent hover:bg-secondary/80')}
        >
          <div className="flex items-center gap-2 truncate">
            <Avatar className="h-6 w-6">
              <AvatarImage src={activeWorkspace.logo_url} alt={activeWorkspace.name} />
              <AvatarFallback>{activeWorkspace.name.substring(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <span className="truncate">{activeWorkspace.name}</span>
          </div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[220px] p-2" align="start">
        <DropdownMenuLabel className="text-xs text-muted-foreground">Workspaces</DropdownMenuLabel>
        {workspaces.map((workspace) => (
          <DropdownMenuItem
            key={workspace.id}
            onClick={() => handleSelect(workspace)}
            className="flex items-center gap-2 cursor-pointer p-2"
          >
            <Avatar className="h-6 w-6">
              <AvatarImage src={workspace.logo_url} alt={workspace.name} />
              <AvatarFallback>{workspace.name.substring(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <span className="flex-1 truncate">{workspace.name}</span>
            <Check className={cn('ml-auto h-4 w-4', activeWorkspace.id === workspace.id ? 'opacity-100' : 'opacity-0')} />
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="cursor-pointer" onClick={() => navigate('/onboarding')}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Create Workspace
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
