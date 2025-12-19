import { FolderIcon } from "lucide-react"

export function EmptyState() {
    return (
        <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <FolderIcon className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-2">No projects yet</h3>
            <p className="text-muted-foreground text-sm">
                Right-click to add a folder or project
            </p>
        </div>
    )
}
