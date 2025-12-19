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

interface RenameDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    value: string
    setValue: (value: string) => void
    onConfirm: () => void
}

export function RenameDialog({
    open,
    onOpenChange,
    value,
    setValue,
    onConfirm,
}: RenameDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Rename</DialogTitle>
                    <DialogDescription>
                        Enter a new name.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="renameName">Name</Label>
                        <Input
                            id="renameName"
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && onConfirm()}
                            autoFocus
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={onConfirm}>Save</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
