"use client"

import { useState, useEffect, useCallback } from "react"
import { invoke } from "@tauri-apps/api/core"
import { open } from "@tauri-apps/plugin-dialog"

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { Plus, FolderPlus } from "lucide-react"

// Components
import { SortableTree } from "./components/SortableTree"
import { ActionBar } from "./components/ActionBar"
import { EmptyState } from "./components/EmptyState"
import { SettingsDialog } from "./components/SettingsDialog"
import { AddFolderDialog } from "./components/AddFolderDialog"
import { RenameDialog } from "./components/RenameDialog"

// Utils & Types
import { buildNestedTree, flattenTree } from "./lib/tree-utils"
import {
  ProjectItem,
  ProjectData,
  AppSettings,
  TreeItemData,
} from "./types"

export default function App() {
  const [items, setItems] = useState<Record<string, TreeItemData>>({})
  const [rootId, setRootId] = useState<string>("root")
  const [settings, setSettings] = useState<AppSettings>({
    default_editor: "vscode",
  })
  const [isLoaded, setIsLoaded] = useState(false)
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set(["root"]))
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [addFolderOpen, setAddFolderOpen] = useState(false)
  const [renameOpen, setRenameOpen] = useState(false)
  const [newFolderName, setNewFolderName] = useState("")
  const [renameValue, setRenameValue] = useState("")
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [parentFolderId, setParentFolderId] = useState<string>("root")

  // System theme detection
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")

    const updateTheme = (e: MediaQueryListEvent | MediaQueryList) => {
      if (e.matches) {
        document.documentElement.classList.add("dark")
      } else {
        document.documentElement.classList.remove("dark")
      }
    }

    updateTheme(mediaQuery)
    mediaQuery.addEventListener("change", updateTheme)
    return () => mediaQuery.removeEventListener("change", updateTheme)
  }, [])

  // Load data on mount
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const projectData = await invoke<ProjectData>("load_projects")
      const settingsData = await invoke<AppSettings>("load_settings")

      const treeItems: Record<string, TreeItemData> = {}
      Object.entries(projectData.items).forEach(([id, item]) => {
        treeItems[id] = {
          id,
          name: item.name,
          path: item.path || undefined,
          children: item.children || [],
          isFolder: item.is_folder,
        }
      })

      setItems(treeItems)
      setRootId(projectData.root_id)
      setSettings(settingsData)
      setExpandedIds(new Set([projectData.root_id]))
      setIsLoaded(true)
    } catch (error) {
      console.error("Failed to load data:", error)
      // Initialize with default
      setItems({
        root: {
          id: "root",
          name: "Projects",
          children: [],
          isFolder: true,
        }
      })
      setIsLoaded(true)
    }
  }

  const saveData = useCallback(async (newItems: Record<string, TreeItemData>) => {
    try {
      const projectItems: Record<string, ProjectItem> = {}
      Object.entries(newItems).forEach(([id, item]) => {
        projectItems[id] = {
          id,
          name: item.name,
          path: item.path,
          children: item.children || [],
          is_folder: item.isFolder,
        }
      })

      await invoke("save_projects", {
        data: {
          items: projectItems,
          root_id: rootId,
        },
      })
    } catch (error) {
      console.error("Failed to save data:", error)
    }
  }, [rootId])

  const saveSettings = async (newSettings: AppSettings) => {
    try {
      await invoke("save_settings", { settings: newSettings })
      setSettings(newSettings)
    } catch (error) {
      console.error("Failed to save settings:", error)
    }
  }

  const generateId = () => {
    return `item_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  const handleToggleExpand = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const handleAddFolder = async () => {
    if (!newFolderName.trim()) return

    const newId = generateId()

    const newItems = {
      ...items,
      [newId]: {
        id: newId,
        name: newFolderName.trim(),
        children: [],
        isFolder: true,
      },
      [parentFolderId]: {
        ...items[parentFolderId],
        children: [...(items[parentFolderId]?.children || []), newId],
      },
    }

    setItems(newItems)
    await saveData(newItems)

    // Expand parent
    setExpandedIds(prev => new Set([...prev, parentFolderId]))

    setNewFolderName("")
    setAddFolderOpen(false)
  }

  const handleAddProject = async (targetFolderId: string) => {
    try {
      const selected = await open({
        directory: true,
        multiple: false,
        title: "Select Project Folder"
      })

      if (!selected) return

      const folderPath = selected as string
      const folderName = folderPath.split(/[/\\]/).pop() || "Project"
      const newId = generateId()

      const newItems = {
        ...items,
        [newId]: {
          id: newId,
          name: folderName,
          path: folderPath,
          children: [],
          isFolder: false,
        },
        [targetFolderId]: {
          ...items[targetFolderId],
          children: [...(items[targetFolderId]?.children || []), newId],
        },
      }

      setItems(newItems)
      await saveData(newItems)

      // Expand parent
      setExpandedIds(prev => new Set([...prev, targetFolderId]))
    } catch (error) {
      console.error("Failed to add project:", error)
    }
  }

  const handleRename = async () => {
    if (!selectedItemId || !renameValue.trim()) return

    const newItems = {
      ...items,
      [selectedItemId]: {
        ...items[selectedItemId],
        name: renameValue.trim(),
      },
    }

    setItems(newItems)
    await saveData(newItems)
    setRenameValue("")
    setSelectedItemId(null)
    setRenameOpen(false)
  }

  const handleDelete = async (itemId: string) => {
    if (itemId === rootId) return

    const newItems = { ...items }

    // Remove from parent
    Object.keys(newItems).forEach((id) => {
      if (newItems[id].children?.includes(itemId)) {
        newItems[id] = {
          ...newItems[id],
          children: newItems[id].children?.filter((c) => c !== itemId),
        }
      }
    })

    // Delete recursively
    const deleteRecursive = (id: string) => {
      const item = newItems[id]
      if (item?.children) {
        item.children.forEach(deleteRecursive)
      }
      delete newItems[id]
    }
    deleteRecursive(itemId)

    setItems(newItems)
    await saveData(newItems)
  }

  const openInEditor = async (path: string, editor: string) => {
    try {
      await invoke("open_in_editor", { path, editor })
    } catch (error) {
      console.error(`Failed to open in ${editor}: `, error)
    }
  }

  const openInExplorer = async (path: string) => {
    try {
      await invoke("open_in_explorer", { path })
    } catch (error) {
      console.error("Failed to open in explorer:", error)
    }
  }

  const openRenameDialog = (id: string, name: string) => {
    setSelectedItemId(id)
    setRenameValue(name)
    setRenameOpen(true)
  }

  const openAddFolderDialog = (parentId: string) => {
    setParentFolderId(parentId)
    setNewFolderName("")
    setAddFolderOpen(true)
  }

  if (!isLoaded) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    )
  }

  const rootItem = items[rootId]
  const hasItems = rootItem && rootItem.children && rootItem.children.length > 0

  return (
    <div className="flex h-screen w-screen flex-col bg-background text-foreground overflow-hidden">
      <ActionBar
        onAddFolder={() => openAddFolderDialog(rootId)}
        onAddProject={() => handleAddProject(rootId)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <ContextMenu>
        <ContextMenuTrigger asChild>
          <main className="flex-1 overflow-auto p-4">
            {!hasItems ? (
              <EmptyState />
            ) : (
              <div className="mx-auto max-w-4xl">
                <SortableTree
                  treeItems={buildNestedTree(items, rootItem.children)}
                  setTreeItems={(newTree) => {
                    const newItems = flattenTree(newTree, items, rootId)
                    setItems(newItems)
                    saveData(newItems)
                  }}
                  level={0}
                  expandedIds={expandedIds}
                  onToggleExpand={handleToggleExpand}
                  onRename={openRenameDialog}
                  onDelete={handleDelete}
                  onAddFolder={openAddFolderDialog}
                  onAddProject={handleAddProject}
                  onOpenEditor={openInEditor}
                  onOpenExplorer={openInExplorer}
                  settings={settings}
                />
              </div>
            )}
          </main>
        </ContextMenuTrigger>
        <ContextMenuContent className="w-48">
          <ContextMenuItem
            onClick={() => openAddFolderDialog(rootId)}
            className="gap-2"
          >
            <FolderPlus className="h-4 w-4" />
            New Folder
          </ContextMenuItem>
          <ContextMenuItem
            onClick={() => handleAddProject(rootId)}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Project
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={settings}
        onSaveSettings={saveSettings}
      />

      <AddFolderDialog
        open={addFolderOpen}
        onOpenChange={setAddFolderOpen}
        folderName={newFolderName}
        setFolderName={setNewFolderName}
        onConfirm={handleAddFolder}
      />

      <RenameDialog
        open={renameOpen}
        onOpenChange={setRenameOpen}
        value={renameValue}
        setValue={setRenameValue}
        onConfirm={handleRename}
      />
    </div>
  )
}
