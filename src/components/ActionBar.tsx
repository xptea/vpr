import { Plus, FolderPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AppSettings } from "@/types";
import vscodeLogo from "@/assets/vscode.png";
import cursorLogo from "@/assets/cursor.png";
import antigravityLogo from "@/assets/antigravity.png";

const editorOptions = [
  { value: "vscode", label: "VS Code", logo: vscodeLogo },
  { value: "cursor", label: "Cursor", logo: cursorLogo },
  { value: "antigravity", label: "Antigravity", logo: antigravityLogo },
] as const;

type EditorValue = AppSettings["default_editor"];

interface ActionBarProps {
  onAddFolder: () => void;
  onAddProject: () => void;
  selectedEditor: EditorValue;
  onSelectEditor: (editor: EditorValue) => void;
}

export function ActionBar({
  onAddFolder,
  onAddProject,
  selectedEditor,
  onSelectEditor,
}: ActionBarProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="w-full flex items-center justify-between gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onAddFolder}
          className="gap-2 h-9 px-3"
        >
          <FolderPlus className="h-4 w-4" />
          New Folder
        </Button>
        <div className="flex items-center gap-5">
          <Button
            variant="outline"
            size="sm"
            onClick={onAddProject}
            className="gap-2 h-9 px-3"
          >
            <Plus className="h-4 w-4" />
            Add Project
          </Button>
          <Tabs
            value={selectedEditor}
            onValueChange={(value) => onSelectEditor(value as EditorValue)}
            className="w-full sm:max-w-32"
          >
            <TabsList className="h-auto flex items-center justify-center gap-1">
              {editorOptions.map((editor) => (
                <TabsTrigger
                  key={editor.value}
                  value={editor.value}
                  className="cursor-pointer flex flex-col h-8 w-12 gap-1 px-1 py-1 text-xs leading-tight"
                  aria-label={editor.label}
                >
                  <img
                    src={editor.logo}
                    alt=""
                    className="h-5! w-5! object-contain"
                    aria-hidden="true"
                  />
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
