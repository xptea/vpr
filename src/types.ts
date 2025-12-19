export interface ProjectItem {
    id: string
    name: string
    path?: string
    children?: string[]
    is_folder: boolean
}

export interface ProjectData {
    items: Record<string, ProjectItem>
    root_id: string
}

export interface AppSettings {
    default_editor: string
}

export interface TreeItemData {
    id: string
    name: string
    path?: string
    children: string[]
    isFolder: boolean
}

export interface SortableTreeItem {
    id: string
    name: string
    path?: string
    isFolder: boolean
    children: SortableTreeItem[]
    chosen?: boolean
    selected?: boolean
}
