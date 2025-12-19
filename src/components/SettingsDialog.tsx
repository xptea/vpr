import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { AppSettings } from "../types"

interface SettingsDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    settings: AppSettings
    onSaveSettings: (settings: AppSettings) => void
}

export function SettingsDialog({
    open,
    onOpenChange,
    settings,
    onSaveSettings,
}: SettingsDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Settings</DialogTitle>
                    <DialogDescription>
                        Configure your default editor.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="defaultEditor">Default Editor</Label>
                        <Select
                            value={settings.default_editor}
                            onValueChange={(value) =>
                                onSaveSettings({ ...settings, default_editor: value })
                            }
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select editor" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="vscode">VS Code</SelectItem>
                                <SelectItem value="cursor">Cursor</SelectItem>
                                <SelectItem value="antigravity">Antigravity</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <DialogFooter>
                    <Button onClick={() => onOpenChange(false)}>Done</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
