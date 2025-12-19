export interface ProjectItem {
    id: string
    name: string
    path?: string
    description?: string
    children?: string[]
    is_folder: boolean
    color?: string
    icon?: string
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
    description?: string
    children: string[]
    isFolder: boolean
    color?: string
    icon?: string
}

export interface SortableTreeItem {
    id: string
    name: string
    path?: string
    description?: string
    isFolder: boolean
    children: SortableTreeItem[]
    chosen?: boolean
    selected?: boolean
    color?: string
    icon?: string
}

