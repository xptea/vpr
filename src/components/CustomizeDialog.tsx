import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { IconPicker, ColorPicker } from "./IconPicker"

interface CustomizeDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    initialColor?: string
    initialIcon?: string
    onConfirm: (color?: string, icon?: string) => void
}

export function CustomizeDialog({
    open,
    onOpenChange,
    initialColor,
    initialIcon,
    onConfirm,
}: CustomizeDialogProps) {
    const [color, setColor] = useState(initialColor)
    const [icon, setIcon] = useState(initialIcon)

    useEffect(() => {
        if (open) {
            setColor(initialColor)
            setIcon(initialIcon)
        }
    }, [open, initialColor, initialIcon])

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Customize</DialogTitle>
                    <DialogDescription>
                        Choose a custom color and icon for this item.
                    </DialogDescription>
                </DialogHeader>

                <Tabs defaultValue="icon" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="icon">Icon</TabsTrigger>
                        <TabsTrigger value="color">Color</TabsTrigger>
                    </TabsList>
                    <TabsContent value="icon" className="mt-4">
                        <IconPicker selectedIcon={icon} onSelect={setIcon} />
                    </TabsContent>
                    <TabsContent value="color" className="mt-4">
                        <ColorPicker selectedColor={color} onSelect={setColor} />
                    </TabsContent>
                </Tabs>

                <DialogFooter className="mt-6">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={() => onConfirm(color, icon)}>Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
