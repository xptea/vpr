import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface AddFolderDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    folderName: string
    setFolderName: (name: string) => void
    onConfirm: () => void
}

export function AddFolderDialog({
    open,
    onOpenChange,
    folderName,
    setFolderName,
    onConfirm,
}: AddFolderDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Create New Folder</DialogTitle>
                    <DialogDescription>
                        Create a folder to organize your projects.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="folderName">Folder Name</Label>
                        <Input
                            id="folderName"
                            value={folderName}
                            onChange={(e) => setFolderName(e.target.value)}
                            placeholder="e.g., Game Engine, Web Apps"
                            onKeyDown={(e) => e.key === "Enter" && onConfirm()}
                            autoFocus
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={onConfirm}>Create</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
