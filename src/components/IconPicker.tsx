import { useState, useMemo } from "react"
import * as Icons from "lucide-react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"

import { cn } from "@/lib/utils"

interface IconPickerProps {
    selectedIcon?: string
    onSelect: (iconName: string) => void
}

export function IconPicker({ selectedIcon, onSelect }: IconPickerProps) {
    const [search, setSearch] = useState("")

    // Get all icon names once (memoized)
    const allIconNames = useMemo(() => {
        return Object.keys(Icons).filter((name) => {
            // Must start with uppercase letter (icon components)
            if (!/^[A-Z]/.test(name)) return false
            // Exclude known non-icon exports
            if (name === "createLucideIcon" || name === "Icon" || name === "icons") return false
            // Must be a valid React component
            const component = (Icons as any)[name]
            return component && (typeof component === "function" || typeof component === "object")
        }).sort() // Sort alphabetically
    }, [])

    // Filter icons based on search
    const iconNames = useMemo(() => {
        if (search) {
            // When searching, show ALL matching icons (no limit)
            return allIconNames.filter((name) =>
                name.toLowerCase().includes(search.toLowerCase())
            )
        }
        // When not searching, show first 200 icons
        return allIconNames.slice(0, 200)
    }, [search, allIconNames])

    const totalIcons = allIconNames.length


    return (
        <div className="flex flex-col gap-4">
            {/* Selected icon indicator and reset button */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    {selectedIcon ? (
                        <>
                            <span>Selected:</span>
                            {(() => {
                                const SelectedIconComponent = (Icons as any)[selectedIcon]
                                return SelectedIconComponent ? <SelectedIconComponent className="h-5 w-5" /> : null
                            })()}
                            <span className="font-medium">{selectedIcon}</span>
                        </>
                    ) : (
                        <span>No icon selected (using default)</span>
                    )}
                </div>
                {selectedIcon && (
                    <button
                        type="button"
                        onClick={() => onSelect("")}
                        className="text-xs text-muted-foreground hover:text-foreground underline"
                    >
                        Reset to default
                    </button>
                )}
            </div>
            <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder={`Search ${totalIcons} icons...`}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8"
                />
            </div>
            {!search && (
                <p className="text-xs text-muted-foreground">
                    Showing {iconNames.length} of {totalIcons} icons. Search to find more.
                </p>
            )}
            {search && (
                <p className="text-xs text-muted-foreground">
                    Found {iconNames.length} icons matching "{search}"
                </p>
            )}
            <div className="h-[300px] overflow-y-auto">
                <div className="grid grid-cols-6 gap-2 p-1">
                    {iconNames.length === 0 ? (
                        <div className="col-span-6 text-center text-muted-foreground py-8">
                            No icons found
                        </div>
                    ) : (
                        iconNames.map((name) => {
                            const IconComponent = (Icons as any)[name]
                            if (!IconComponent) return null
                            return (
                                <button
                                    key={name}
                                    type="button"
                                    onClick={() => onSelect(name)}
                                    className={cn(
                                        "flex items-center justify-center p-2 rounded-md hover:bg-accent transition-colors",
                                        selectedIcon === name && "bg-accent ring-2 ring-ring"
                                    )}
                                    title={name}
                                >
                                    <IconComponent className="h-6 w-6" />
                                </button>
                            )
                        })
                    )}
                </div>
            </div>
        </div>
    )
}

const COLORS = [
    "#f87171", "#fb923c", "#fbbf24", "#facc15", "#a3e635", "#4ade80",
    "#34d399", "#2dd4bf", "#22d3ee", "#38bdf8", "#60a5fa", "#818cf8",
    "#a78bfa", "#c084fc", "#e879f9", "#f472b6", "#fb7185", "#94a3b8"
]

interface ColorPickerProps {
    selectedColor?: string
    onSelect: (color: string) => void
}

export function ColorPicker({ selectedColor, onSelect }: ColorPickerProps) {
    return (
        <div className="flex flex-col gap-4">
            {/* Selected color preview */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    {selectedColor ? (
                        <>
                            <span>Selected:</span>
                            <div
                                className="h-5 w-5 rounded-full border border-border"
                                style={{ backgroundColor: selectedColor }}
                            />
                            <span className="font-medium font-mono">{selectedColor}</span>
                        </>
                    ) : (
                        <span>No color selected (using default)</span>
                    )}
                </div>
            </div>
            <div className="grid grid-cols-6 gap-3">
                {COLORS.map((color) => (
                    <button
                        key={color}
                        type="button"
                        onClick={() => onSelect(color)}
                        className={cn(
                            "h-10 w-10 rounded-full border border-border transition-transform hover:scale-110",
                            selectedColor === color && "ring-2 ring-ring ring-offset-2"
                        )}
                        style={{ backgroundColor: color }}
                    />
                ))}
                <button
                    type="button"
                    onClick={() => onSelect("")}
                    className={cn(
                        "h-10 w-10 rounded-full border border-border flex items-center justify-center hover:scale-110",
                        !selectedColor && "ring-2 ring-ring ring-offset-2"
                    )}
                    title="Reset color"
                >
                    <Icons.X className="h-4 w-4" />
                </button>
            </div>
        </div>
    )
}
