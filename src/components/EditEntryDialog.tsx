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
import { Textarea } from "@/components/ui/textarea"

interface EditEntryDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    name: string
    setName: (value: string) => void
    description: string
    setDescription: (value: string) => void
    onConfirm: () => void
}

export function EditEntryDialog({
    open,
    onOpenChange,
    name,
    setName,
    description,
    setDescription,
    onConfirm,
}: EditEntryDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Edit Details</DialogTitle>
                    <DialogDescription>
                        Update the name and description for this item.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="editName">Name</Label>
                        <Input
                            id="editName"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Enter name..."
                            autoFocus
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="editDescription">Description</Label>
                        <Textarea
                            id="editDescription"
                            value={description}
                            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setDescription(e.target.value)}
                            placeholder="Enter description..."
                            className="min-h-[100px] resize-none"
                            onKeyDown={(e: React.KeyboardEvent<HTMLTextAreaElement>) => {
                                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                                    onConfirm()
                                }
                            }}
                        />
                        <p className="text-[10px] text-muted-foreground">
                            Tip: Press Ctrl+Enter to save
                        </p>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={onConfirm}>Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
