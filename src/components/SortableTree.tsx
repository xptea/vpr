import { useEffect, useMemo, useRef, useState, type HTMLAttributes } from "react"
import {
    closestCenter,
    DndContext,
    DragEndEvent,
    DragMoveEvent,
    DragOverEvent,
    DragOverlay,
    DragStartEvent,
    PointerSensor,
    useSensor,
    useSensors,
} from "@dnd-kit/core"
import {
    arrayMove,
    SortableContext,
    useSortable,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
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
    Palette,
} from "lucide-react"
import * as LucideIcons from "lucide-react"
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

const INDENTATION_WIDTH = 20
const HOVER_OPEN_DELAY = 350

interface SortableTreeProps {
    treeItems: SortableTreeItem[]
    onTreeChange: (items: SortableTreeItem[]) => void
    expandedIds: Set<string>
    onToggleExpand: (id: string) => void
    onRename: (id: string, name: string) => void
    onDelete: (id: string) => void
    onAddFolder: (parentId: string) => void
    onAddProject: (parentId: string) => void
    onOpenEditor: (path: string, editor: string) => void
    onOpenExplorer: (path: string) => void
    onUpdateDescription: (id: string, description: string) => void
    onCustomize: (id: string, color?: string, icon?: string) => void
    settings: AppSettings
}

interface FlattenedItem extends SortableTreeItem {
    parentId: string | null
    depth: number
    index: number
}

function flattenTree(
    items: SortableTreeItem[],
    parentId: string | null = null,
    depth = 0
): FlattenedItem[] {
    return items.reduce<FlattenedItem[]>((acc, item, index) => {
        acc.push({ ...item, parentId, depth, index })
        if (item.children.length) {
            acc.push(...flattenTree(item.children, item.id, depth + 1))
        }
        return acc
    }, [])
}

function removeChildrenOf(items: FlattenedItem[], ids: string[]) {
    const excluded = new Set(ids)
    return items.filter((item) => {
        if (item.parentId && excluded.has(item.parentId)) {
            excluded.add(item.id)
            return false
        }
        return true
    })
}

function clamp(value: number, min: number, max: number) {
    return Math.max(min, Math.min(value, max))
}

function getParentId(items: FlattenedItem[], index: number, depth: number) {
    if (depth === 0) return null
    const parent = items
        .slice(0, index)
        .reverse()
        .find((item) => item.depth === depth - 1)
    return parent ? parent.id : null
}

function getProjection(
    items: FlattenedItem[],
    activeId: string,
    overId: string,
    offsetX: number,
    indentationWidth: number
) {
    const activeIndex = items.findIndex((item) => item.id === activeId)
    const overIndex = items.findIndex((item) => item.id === overId)
    if (activeIndex === -1 || overIndex === -1) return null

    const activeItem = items[activeIndex]
    const newItems = arrayMove(items, activeIndex, overIndex)
    const previousItem = newItems[overIndex - 1]
    const nextItem = newItems[overIndex + 1]
    const dragDepth = Math.round(offsetX / indentationWidth)
    const projectedDepth = activeItem.depth + dragDepth
    const maxDepth = previousItem
        ? previousItem.depth + (previousItem.isFolder ? 1 : 0)
        : 0
    const minDepth = nextItem ? nextItem.depth : 0
    const depth = clamp(projectedDepth, minDepth, maxDepth)
    const parentId = getParentId(newItems, overIndex, depth)

    return { depth, parentId }
}

function getDescendantIds(items: FlattenedItem[], id: string) {
    const index = items.findIndex((item) => item.id === id)
    if (index === -1) return new Set<string>()
    const depth = items[index].depth
    const descendants = new Set<string>()
    for (let i = index + 1; i < items.length; i += 1) {
        if (items[i].depth <= depth) break
        descendants.add(items[i].id)
    }
    return descendants
}

function removeItem(
    items: SortableTreeItem[],
    id: string
): { tree: SortableTreeItem[]; removed: SortableTreeItem | null } {
    let removed: SortableTreeItem | null = null
    const next = items.flatMap((item) => {
        if (item.id === id) {
            removed = item
            return []
        }
        if (item.children.length) {
            const result = removeItem(item.children, id)
            if (result.removed) {
                removed = result.removed
                return [{ ...item, children: result.tree }]
            }
        }
        return [item]
    })

    return { tree: next, removed }
}

function insertItem(
    items: SortableTreeItem[],
    parentId: string | null,
    index: number,
    item: SortableTreeItem
): { tree: SortableTreeItem[]; inserted: boolean } {
    if (parentId === null) {
        const next = [...items]
        const targetIndex = clamp(index, 0, next.length)
        next.splice(targetIndex, 0, item)
        return { tree: next, inserted: true }
    }

    let inserted = false
    const next = items.map((current) => {
        if (current.id === parentId && current.isFolder) {
            const children = [...current.children]
            const targetIndex = clamp(index, 0, children.length)
            children.splice(targetIndex, 0, item)
            inserted = true
            return { ...current, children }
        }

        if (current.children.length) {
            const result = insertItem(current.children, parentId, index, item)
            if (result.inserted) {
                inserted = true
                return { ...current, children: result.tree }
            }
        }

        return current
    })

    return { tree: next, inserted }
}

function TreeItemContent({
    item,
    depth,
    isExpanded,
    rowProps,
    onToggleExpand,
    onRename,
    onDelete,
    onAddFolder,
    onAddProject,
    onOpenEditor,
    onOpenExplorer,
    onUpdateDescription,
    onCustomize,
    settings,
    showContextMenu = true,
}: {
    item: SortableTreeItem
    depth: number
    isExpanded: boolean
    rowProps?: HTMLAttributes<HTMLDivElement>
    onToggleExpand: (id: string) => void
    onRename: (id: string, name: string) => void
    onDelete: (id: string) => void
    onAddFolder: (parentId: string) => void
    onAddProject: (parentId: string) => void
    onOpenEditor: (path: string, editor: string) => void
    onOpenExplorer: (path: string) => void
    onUpdateDescription?: (id: string, description: string) => void
    onCustomize?: (id: string, color?: string, icon?: string) => void
    settings: AppSettings
    showContextMenu?: boolean
}) {
    const [isEditingDescription, setIsEditingDescription] = useState(false)
    const [descriptionValue, setDescriptionValue] = useState(item.description || "")
    const descriptionInputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        setDescriptionValue(item.description || "")
    }, [item.description])

    useEffect(() => {
        if (isEditingDescription && descriptionInputRef.current) {
            descriptionInputRef.current.focus()
            descriptionInputRef.current.select()
        }
    }, [isEditingDescription])

    const handleDescriptionSave = () => {
        if (onUpdateDescription) {
            onUpdateDescription(item.id, descriptionValue.trim())
        }
        setIsEditingDescription(false)
    }

    const handleDescriptionKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            e.preventDefault()
            handleDescriptionSave()
        } else if (e.key === "Escape") {
            setDescriptionValue(item.description || "")
            setIsEditingDescription(false)
        }
    }

    const { className: rowClassName, style: rowStyle, ...rowHandlers } =
        rowProps || {}

    const rowContent = (
        <div
            className={cn(
                "flex items-center gap-1 py-1.5 px-2 rounded-md select-none group transition-colors duration-150",
                "hover:bg-accent/50",
                rowClassName
            )}
            style={{
                paddingLeft: `${depth * INDENTATION_WIDTH + 8}px`,
                ...rowStyle,
            }}
            {...rowHandlers}
        >
            <div
                className="flex items-center gap-1 min-w-0 shrink-0"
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
                        className="p-0.5 hover:bg-accent rounded"
                        onClick={(event) => {
                            event.stopPropagation()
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

                {(() => {
                    const CustomIcon = item.icon ? (LucideIcons as any)[item.icon] : null
                    if (CustomIcon) {
                        return <CustomIcon className="h-4 w-4 shrink-0" style={{ color: item.color }} />
                    }
                    if (item.isFolder) {
                        return <FolderIcon className="h-4 w-4 text-muted-foreground fill-current shrink-0" style={{ color: item.color }} />
                    }
                    return <File className="h-4 w-4 text-muted-foreground shrink-0" style={{ color: item.color }} />
                })()}

                <span className="truncate text-sm font-medium" style={{ color: item.color }}>{item.name}</span>
            </div>

            <div className="flex-1 min-w-0 flex items-center gap-2 ml-2">
                {isEditingDescription ? (
                    <input
                        ref={descriptionInputRef}
                        type="text"
                        value={descriptionValue}
                        onChange={(e) => setDescriptionValue(e.target.value)}
                        onBlur={handleDescriptionSave}
                        onKeyDown={handleDescriptionKeyDown}
                        onClick={(e) => e.stopPropagation()}
                        className="flex-1 text-xs bg-accent/50 border border-border rounded px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-ring min-w-0"
                        placeholder="Add a description..."
                    />
                ) : (
                    <span
                        className={cn(
                            "text-xs truncate cursor-text transition-colors",
                            item.description
                                ? "text-muted-foreground"
                                : "text-muted-foreground/50 italic opacity-0 group-hover:opacity-100"
                        )}
                        onClick={(e) => {
                            e.stopPropagation()
                            if (showContextMenu && onUpdateDescription) {
                                setIsEditingDescription(true)
                            }
                        }}
                    >
                        {item.description || "Add description..."}
                    </span>
                )}
            </div>
        </div>
    )

    if (!showContextMenu) {
        return rowContent
    }

    return (
        <ContextMenu>
            <ContextMenuTrigger asChild>{rowContent}</ContextMenuTrigger>
            <ContextMenuContent className="w-56">
                {!item.isFolder && item.path && (
                    <>
                        <ContextMenuItem
                            onClick={() =>
                                onOpenEditor(item.path!, settings.default_editor)
                            }
                            className="gap-2"
                        >
                            <File className="h-4 w-4" />
                            Open in{" "}
                            {settings.default_editor === "vscode"
                                ? "VS Code"
                                : settings.default_editor === "cursor"
                                    ? "Cursor"
                                    : "Antigravity"}
                        </ContextMenuItem>
                        <ContextMenuSub>
                            <ContextMenuSubTrigger className="gap-2">
                                <ExternalLink className="h-4 w-4" />
                                Open in...
                            </ContextMenuSubTrigger>
                            <ContextMenuSubContent>
                                <ContextMenuItem
                                    onClick={() => onOpenEditor(item.path!, "vscode")}
                                >
                                    VS Code
                                </ContextMenuItem>
                                <ContextMenuItem
                                    onClick={() => onOpenEditor(item.path!, "cursor")}
                                >
                                    Cursor
                                </ContextMenuItem>
                                <ContextMenuItem
                                    onClick={() =>
                                        onOpenEditor(item.path!, "antigravity")
                                    }
                                >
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
                        <ContextMenuSeparator />
                        <ContextMenuItem
                            onClick={() => onCustomize?.(item.id, item.color, item.icon)}
                            className="gap-2"
                        >
                            <Palette className="h-4 w-4" />
                            Customize...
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
                        <ContextMenuSeparator />
                        <ContextMenuItem
                            onClick={() => onCustomize?.(item.id, item.color, item.icon)}
                            className="gap-2"
                        >
                            <Palette className="h-4 w-4" />
                            Customize...
                        </ContextMenuItem>
                    </>
                )}
            </ContextMenuContent>
        </ContextMenu>
    )
}

function SortableTreeRow({
    item,
    depth,
    isExpanded,
    onToggleExpand,
    onRename,
    onDelete,
    onAddFolder,
    onAddProject,
    onOpenEditor,
    onOpenExplorer,
    onUpdateDescription,
    onCustomize,
    settings,
    isTreeDragging,
    draggingId,
}: {
    item: FlattenedItem
    depth: number
    isExpanded: boolean
    onToggleExpand: (id: string) => void
    onRename: (id: string, name: string) => void
    onDelete: (id: string) => void
    onAddFolder: (parentId: string) => void
    onAddProject: (parentId: string) => void
    onOpenEditor: (path: string, editor: string) => void
    onOpenExplorer: (path: string) => void
    onUpdateDescription: (id: string, description: string) => void
    onCustomize: (id: string, color?: string, icon?: string) => void
    settings: AppSettings
    isTreeDragging: boolean
    draggingId: string | null
}) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
        isSorting,
    } = useSortable({
        id: item.id,
        animateLayoutChanges: ({ isSorting }) => isSorting,
    })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition: isSorting ? transition : "none",
        opacity: isDragging ? 0.4 : 1,
    }
    const hoverTimerRef = useRef<number | null>(null)

    const clearHoverTimer = () => {
        if (hoverTimerRef.current !== null) {
            window.clearTimeout(hoverTimerRef.current)
            hoverTimerRef.current = null
        }
    }

    useEffect(() => clearHoverTimer, [])
    useEffect(() => {
        if (!isTreeDragging) {
            clearHoverTimer()
        }
    }, [isTreeDragging])

    const handleMouseEnter = () => {
        if (!isTreeDragging || draggingId === item.id) return
        if (!item.isFolder || isExpanded) return
        clearHoverTimer()
        hoverTimerRef.current = window.setTimeout(() => {
            if (isTreeDragging) {
                onToggleExpand(item.id)
            }
            hoverTimerRef.current = null
        }, HOVER_OPEN_DELAY)
    }

    const handleMouseLeave = () => {
        clearHoverTimer()
    }

    return (
        <div ref={setNodeRef} style={style}>
            <TreeItemContent
                item={item}
                depth={depth}
                isExpanded={isExpanded}
                rowProps={{
                    ...attributes,
                    ...listeners,
                    className: "cursor-grab active:cursor-grabbing touch-none",
                    onMouseEnter: handleMouseEnter,
                    onMouseLeave: handleMouseLeave,
                }}
                onToggleExpand={onToggleExpand}
                onRename={onRename}
                onDelete={onDelete}
                onAddFolder={onAddFolder}
                onAddProject={onAddProject}
                onOpenEditor={onOpenEditor}
                onOpenExplorer={onOpenExplorer}
                onUpdateDescription={onUpdateDescription}
                onCustomize={onCustomize}
                settings={settings}
            />
        </div>
    )
}

export function SortableTree({
    treeItems,
    onTreeChange,
    expandedIds,
    onToggleExpand,
    onRename,
    onDelete,
    onAddFolder,
    onAddProject,
    onOpenEditor,
    onOpenExplorer,
    onUpdateDescription,
    onCustomize,
    settings,
}: SortableTreeProps) {
    const [activeId, setActiveId] = useState<string | null>(null)
    const [overId, setOverId] = useState<string | null>(null)
    const [offsetLeft, setOffsetLeft] = useState(0)

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: { distance: 4 },
        })
    )

    const flattenedItems = useMemo(() => flattenTree(treeItems), [treeItems])
    const itemsById = useMemo(() => {
        const map = new Map<string, FlattenedItem>()
        flattenedItems.forEach((item) => map.set(item.id, item))
        return map
    }, [flattenedItems])

    const collapsedIds = useMemo(
        () =>
            flattenedItems
                .filter(
                    (item) =>
                        item.isFolder &&
                        item.children.length > 0 &&
                        !expandedIds.has(item.id)
                )
                .map((item) => item.id),
        [expandedIds, flattenedItems]
    )

    const visibleItems = useMemo(() => {
        const excluded = activeId ? [...collapsedIds, activeId] : collapsedIds
        return removeChildrenOf(flattenedItems, excluded)
    }, [activeId, collapsedIds, flattenedItems])

    const sortedIds = useMemo(
        () => visibleItems.map((item) => item.id),
        [visibleItems]
    )

    const projected =
        activeId && overId
            ? getProjection(
                visibleItems,
                activeId,
                overId,
                offsetLeft,
                INDENTATION_WIDTH
            )
            : null

    const activeItem = activeId ? itemsById.get(activeId) : null

    const handleDragStart = ({ active }: DragStartEvent) => {
        setActiveId(active.id as string)
        setOverId(active.id as string)
    }

    const handleDragMove = ({ delta }: DragMoveEvent) => {
        setOffsetLeft(delta.x)
    }

    const handleDragOver = ({ over }: DragOverEvent) => {
        setOverId(over?.id ? (over.id as string) : null)
    }

    const handleDragCancel = () => {
        setActiveId(null)
        setOverId(null)
        setOffsetLeft(0)
    }

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        if (!over || !projected) {
            handleDragCancel()
            return
        }

        const activeIdValue = active.id as string
        const overIdValue = over.id as string
        const activeIndex = visibleItems.findIndex(
            (item) => item.id === activeIdValue
        )
        const overIndex = visibleItems.findIndex(
            (item) => item.id === overIdValue
        )

        if (activeIndex === -1 || overIndex === -1) {
            handleDragCancel()
            return
        }

        const descendants = getDescendantIds(flattenedItems, activeIdValue)
        if (projected.parentId && descendants.has(projected.parentId)) {
            handleDragCancel()
            return
        }

        const reordered = arrayMove(visibleItems, activeIndex, overIndex).map(
            (item) =>
                item.id === activeIdValue
                    ? {
                        ...item,
                        parentId: projected.parentId,
                        depth: projected.depth,
                    }
                    : item
        )

        const parentItem = projected.parentId
            ? itemsById.get(projected.parentId)
            : null

        const nextParentId =
            parentItem && !parentItem.isFolder
                ? parentItem.parentId
                : projected.parentId

        const adjustedItems = reordered.map((item) =>
            item.id === activeIdValue
                ? { ...item, parentId: nextParentId }
                : item
        )
        const siblings = adjustedItems.filter(
            (item) => item.parentId === nextParentId
        )
        let nextIndex = siblings.findIndex(
            (item) => item.id === activeIdValue
        )
        if (nextIndex < 0) {
            nextIndex = 0
        }

        if (nextParentId && !expandedIds.has(nextParentId)) {
            const collapsedParent = itemsById.get(nextParentId)
            nextIndex = collapsedParent ? collapsedParent.children.length : 0
        }

        const activeItemData = itemsById.get(activeIdValue)
        if (
            activeItemData &&
            activeItemData.parentId === nextParentId &&
            activeItemData.index === nextIndex
        ) {
            handleDragCancel()
            return
        }

        const removedResult = removeItem(treeItems, activeIdValue)
        if (!removedResult.removed) {
            handleDragCancel()
            return
        }

        const insertResult = insertItem(
            removedResult.tree,
            nextParentId ?? null,
            nextIndex,
            removedResult.removed
        )

        if (insertResult.inserted) {
            onTreeChange(insertResult.tree)
            if (nextParentId && !expandedIds.has(nextParentId)) {
                const parentItem = itemsById.get(nextParentId)
                if (parentItem?.isFolder) {
                    onToggleExpand(nextParentId)
                }
            }
        }

        handleDragCancel()
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragMove={handleDragMove}
            onDragOver={handleDragOver}
            onDragCancel={handleDragCancel}
            onDragEnd={handleDragEnd}
        >
            <SortableContext items={sortedIds} strategy={verticalListSortingStrategy}>
                <div className="min-h-[4px]">
                    {visibleItems.map((item) => {
                        const isExpanded = expandedIds.has(item.id)
                        const depth =
                            projected && item.id === activeId
                                ? projected.depth
                                : item.depth

                        return (
                            <SortableTreeRow
                                key={item.id}
                                item={item}
                                depth={depth}
                                isExpanded={isExpanded}
                                onToggleExpand={onToggleExpand}
                                onRename={onRename}
                                onDelete={onDelete}
                                onAddFolder={onAddFolder}
                                onAddProject={onAddProject}
                                onOpenEditor={onOpenEditor}
                                onOpenExplorer={onOpenExplorer}
                                onUpdateDescription={onUpdateDescription}
                                onCustomize={onCustomize}
                                settings={settings}
                                isTreeDragging={Boolean(activeId)}
                                draggingId={activeId}
                            />
                        )
                    })}
                </div>
            </SortableContext>

            <DragOverlay>
                {activeItem ? (
                    <div className="pointer-events-none">
                        <TreeItemContent
                            item={activeItem}
                            depth={projected ? projected.depth : activeItem.depth}
                            isExpanded={expandedIds.has(activeItem.id)}
                            onToggleExpand={onToggleExpand}
                            onRename={onRename}
                            onDelete={onDelete}
                            onAddFolder={onAddFolder}
                            onAddProject={onAddProject}
                            onOpenEditor={onOpenEditor}
                            onOpenExplorer={onOpenExplorer}
                            onCustomize={onCustomize}
                            settings={settings}
                            showContextMenu={false}
                        />
                    </div>
                ) : null}
            </DragOverlay>
        </DndContext>
    )
}
