import { Plus, FolderPlus, Settings } from "lucide-react"
import { Button } from "@/components/ui/button"

interface ActionBarProps {
    onAddFolder: () => void
    onAddProject: () => void
    onOpenSettings: () => void
}

export function ActionBar({ onAddFolder, onAddProject, onOpenSettings }: ActionBarProps) {
    return (
        <div className="flex items-center justify-end gap-2 p-4 border-b border-border">
            <Button
                variant="outline"
                size="sm"
                onClick={onAddFolder}
                className="gap-2 h-9 px-3"
            >
                <FolderPlus className="h-4 w-4" />
                New Folder
            </Button>
            <Button
                variant="outline"
                size="sm"
                onClick={onAddProject}
                className="gap-2 h-9 px-3"
            >
                <Plus className="h-4 w-4" />
                Add Project
            </Button>
            <Button
                variant="ghost"
                size="icon"
                onClick={onOpenSettings}
                className="h-9 w-9"
            >
                <Settings className="h-4 w-4" />
            </Button>
        </div>
    )
}
