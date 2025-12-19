import { TreeItemData, SortableTreeItem } from "../types"

export function buildNestedTree(
    items: Record<string, TreeItemData>,
    parentChildren: string[]
): SortableTreeItem[] {
    const result: SortableTreeItem[] = []
    for (const id of parentChildren) {
        const item = items[id]
        if (!item) continue
        result.push({
            id: item.id,
            name: item.name,
            path: item.path,
            description: item.description,
            isFolder: item.isFolder,
            children: item.isFolder ? buildNestedTree(items, item.children) : [],
            color: item.color,
            icon: item.icon,
        })
    }
    return result
}

export function flattenTree(
    tree: SortableTreeItem[],
    items: Record<string, TreeItemData>,
    parentId: string | null
): Record<string, TreeItemData> {
    let result = { ...items }

    if (parentId && result[parentId]) {
        result[parentId] = {
            ...result[parentId],
            children: tree.map((item) => item.id),
        }
    }

    tree.forEach((item) => {
        result[item.id] = {
            id: item.id,
            name: item.name,
            path: item.path,
            description: item.description,
            isFolder: item.isFolder,
            children: item.children.map((child) => child.id),
            color: item.color,
            icon: item.icon,
        }

        if (item.isFolder && item.children.length > 0) {
            result = flattenTree(item.children, result, item.id)
        }
    })

    return result
}
