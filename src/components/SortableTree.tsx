import {
    FolderIcon,
    FolderOpenIcon,
    File,
    Plus,
    FolderPlus,
    Trash2,
    Pencil,
    ExternalLink,
    ChevronRight,
    ChevronDown,
    GripVertical
} from "lucide-react"
import { ReactSortable } from "react-sortablejs"
import {
    ContextMenu,
    ContextMenuContent,
    ContextMenuItem,
    ContextMenuSeparator,
    ContextMenuSub,
    ContextMenuSubContent,
    ContextMenuSubTrigger,
    ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { cn } from "@/lib/utils"
import { SortableTreeItem, AppSettings } from "../types"

interface SortableTreeProps {
    treeItems: SortableTreeItem[]
    setTreeItems: (items: SortableTreeItem[]) => void
    level?: number
    expandedIds: Set<string>
    onToggleExpand: (id: string) => void
    onRename: (id: string, name: string) => void
    onDelete: (id: string) => void
    onAddFolder: (parentId: string) => void
    onAddProject: (parentId: string) => void
    onOpenEditor: (path: string, editor: string) => void
    onOpenExplorer: (path: string) => void
    settings: AppSettings
}

export function SortableTree({
    treeItems,
    setTreeItems,
    level = 0,
    expandedIds,
    onToggleExpand,
    onRename,
    onDelete,
    onAddFolder,
    onAddProject,
    onOpenEditor,
    onOpenExplorer,
    settings,
}: SortableTreeProps) {
    const indent = level * 20

    return (
        <ReactSortable
            list={treeItems}
            setList={setTreeItems}
            group="nested"
            animation={150}
            fallbackOnBody
            swapThreshold={0.65}
            ghostClass="opacity-40"
            chosenClass="ring-2 ring-primary/50"
            dragClass="shadow-lg"
            handle=".drag-handle"
            filter=".no-drag"
            preventOnFilter={true}
            forceFallback={true}
            className="min-h-[4px]"
        >
            {treeItems.map((item) => {
                const isExpanded = expandedIds.has(item.id)

                return (
                    <div key={item.id} data-id={item.id}>
                        <div
                            className={cn(
                                "flex items-center gap-1 py-1.5 px-2 rounded-md select-none group transition-all duration-150",
                                "hover:bg-accent/50"
                            )}
                            style={{ paddingLeft: `${indent + 8}px` }}
                        >
                            <GripVertical className="drag-handle h-3 w-3 text-muted-foreground opacity-30 group-hover:opacity-70 cursor-grab active:cursor-grabbing transition-opacity shrink-0" />

                            <ContextMenu>
                                <ContextMenuTrigger asChild>
                                    <div
                                        className="flex items-center gap-1 flex-1 cursor-pointer min-w-0"
                                        onClick={() => {
                                            if (item.isFolder) {
                                                onToggleExpand(item.id)
                                            }
                                        }}
                                        onDoubleClick={() => {
                                            if (!item.isFolder && item.path) {
                                                onOpenEditor(item.path, settings.default_editor)
                                            }
                                        }}
                                    >
                                        {item.isFolder ? (
                                            <button
                                                className="p-0.5 hover:bg-accent rounded no-drag"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    onToggleExpand(item.id)
                                                }}
                                            >
                                                {isExpanded ? (
                                                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                                ) : (
                                                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                                )}
                                            </button>
                                        ) : (
                                            <span className="w-5" />
                                        )}

                                        {item.isFolder ? (
                                            isExpanded ? (
                                                <FolderOpenIcon className="h-4 w-4 text-muted-foreground shrink-0" />
                                            ) : (
                                                <FolderIcon className="h-4 w-4 text-muted-foreground shrink-0" />
                                            )
                                        ) : (
                                            <File className="h-4 w-4 text-muted-foreground shrink-0" />
                                        )}

                                        <span className="truncate text-sm">{item.name}</span>

                                        {item.path && (
                                            <span className="text-xs text-muted-foreground truncate ml-2 max-w-[200px]">
                                                {item.path}
                                            </span>
                                        )}
                                    </div>
                                </ContextMenuTrigger>

                                <ContextMenuContent className="w-56">
                                    {!item.isFolder && item.path && (
                                        <>
                                            <ContextMenuItem
                                                onClick={() => onOpenEditor(item.path!, settings.default_editor)}
                                                className="gap-2"
                                            >
                                                <File className="h-4 w-4" />
                                                Open in {settings.default_editor === "vscode" ? "VS Code" :
                                                    settings.default_editor === "cursor" ? "Cursor" : "Antigravity"}
                                            </ContextMenuItem>
                                            <ContextMenuSub>
                                                <ContextMenuSubTrigger className="gap-2">
                                                    <ExternalLink className="h-4 w-4" />
                                                    Open in...
                                                </ContextMenuSubTrigger>
                                                <ContextMenuSubContent>
                                                    <ContextMenuItem onClick={() => onOpenEditor(item.path!, "vscode")}>
                                                        VS Code
                                                    </ContextMenuItem>
                                                    <ContextMenuItem onClick={() => onOpenEditor(item.path!, "cursor")}>
                                                        Cursor
                                                    </ContextMenuItem>
                                                    <ContextMenuItem onClick={() => onOpenEditor(item.path!, "antigravity")}>
                                                        Antigravity
                                                    </ContextMenuItem>
                                                </ContextMenuSubContent>
                                            </ContextMenuSub>
                                            <ContextMenuItem
                                                onClick={() => onOpenExplorer(item.path!)}
                                                className="gap-2"
                                            >
                                                <FolderOpenIcon className="h-4 w-4" />
                                                Open in File Explorer
                                            </ContextMenuItem>
                                            <ContextMenuSeparator />
                                            <ContextMenuItem
                                                onClick={() => onRename(item.id, item.name)}
                                                className="gap-2"
                                            >
                                                <Pencil className="h-4 w-4" />
                                                Rename
                                            </ContextMenuItem>
                                            <ContextMenuItem
                                                onClick={() => onDelete(item.id)}
                                                className="gap-2 text-destructive focus:text-destructive"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                                Remove
                                            </ContextMenuItem>
                                        </>
                                    )}

                                    {item.isFolder && (
                                        <>
                                            <ContextMenuItem
                                                onClick={() => onAddFolder(item.id)}
                                                className="gap-2"
                                            >
                                                <FolderPlus className="h-4 w-4" />
                                                Add Subfolder
                                            </ContextMenuItem>
                                            <ContextMenuItem
                                                onClick={() => onAddProject(item.id)}
                                                className="gap-2"
                                            >
                                                <Plus className="h-4 w-4" />
                                                Add Project
                                            </ContextMenuItem>
                                            <ContextMenuSeparator />
                                            <ContextMenuItem
                                                onClick={() => onRename(item.id, item.name)}
                                                className="gap-2"
                                            >
                                                <Pencil className="h-4 w-4" />
                                                Rename
                                            </ContextMenuItem>
                                            <ContextMenuItem
                                                onClick={() => onDelete(item.id)}
                                                className="gap-2 text-destructive focus:text-destructive"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                                Delete
                                            </ContextMenuItem>
                                        </>
                                    )}
                                </ContextMenuContent>
                            </ContextMenu>
                        </div>

                        {item.isFolder && isExpanded && (
                            <SortableTree
                                treeItems={item.children}
                                setTreeItems={(newChildren) => {
                                    const newItems = treeItems.map((i) =>
                                        i.id === item.id ? { ...i, children: newChildren } : i
                                    )
                                    setTreeItems(newItems)
                                }}
                                level={level + 1}
                                expandedIds={expandedIds}
                                onToggleExpand={onToggleExpand}
                                onRename={onRename}
                                onDelete={onDelete}
                                onAddFolder={onAddFolder}
                                onAddProject={onAddProject}
                                onOpenEditor={onOpenEditor}
                                onOpenExplorer={onOpenExplorer}
                                settings={settings}
                            />
                        )}
                    </div>
                )
            })}
        </ReactSortable>
    )
}
