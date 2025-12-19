use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use std::process::Command;
use tauri::Manager;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ProjectItem {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub path: Option<String>,
    #[serde(default)]
    pub description: Option<String>,
    #[serde(default)]
    pub children: Option<Vec<String>>,
    pub is_folder: bool,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ProjectData {
    pub items: HashMap<String, ProjectItem>,
    pub root_id: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AppSettings {
    pub default_editor: String,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            default_editor: "vscode".to_string(),
        }
    }
}

fn get_data_dir(app: &tauri::AppHandle) -> PathBuf {
    app.path()
        .app_data_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
}

fn get_projects_file(app: &tauri::AppHandle) -> PathBuf {
    get_data_dir(app).join("projects.json")
}

fn get_settings_file(app: &tauri::AppHandle) -> PathBuf {
    get_data_dir(app).join("settings.json")
}

fn ensure_data_dir(app: &tauri::AppHandle) -> Result<(), String> {
    let dir = get_data_dir(app);
    if !dir.exists() {
        fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn load_projects(app: tauri::AppHandle) -> Result<ProjectData, String> {
    ensure_data_dir(&app)?;
    let file_path = get_projects_file(&app);

    if file_path.exists() {
        let content = fs::read_to_string(&file_path).map_err(|e| e.to_string())?;
        serde_json::from_str(&content).map_err(|e| e.to_string())
    } else {
        // Return default structure with a root folder
        let mut items = HashMap::new();
        items.insert(
            "root".to_string(),
            ProjectItem {
                id: "root".to_string(),
                name: "Projects".to_string(),
                path: None,
                description: None,
                children: Some(vec![]),
                is_folder: true,
            },
        );
        let default_data = ProjectData {
            items,
            root_id: "root".to_string(),
        };

        // Save the default data immediately
        let content = serde_json::to_string_pretty(&default_data).map_err(|e| e.to_string())?;
        fs::write(&file_path, content).map_err(|e| e.to_string())?;

        Ok(default_data)
    }
}

#[tauri::command]
fn save_projects(app: tauri::AppHandle, data: ProjectData) -> Result<(), String> {
    ensure_data_dir(&app)?;
    let file_path = get_projects_file(&app);
    let content = serde_json::to_string_pretty(&data).map_err(|e| e.to_string())?;
    fs::write(&file_path, content).map_err(|e| e.to_string())
}

#[tauri::command]
fn load_settings(app: tauri::AppHandle) -> Result<AppSettings, String> {
    ensure_data_dir(&app)?;
    let file_path = get_settings_file(&app);

    if file_path.exists() {
        let content = fs::read_to_string(&file_path).map_err(|e| e.to_string())?;
        serde_json::from_str(&content).map_err(|e| e.to_string())
    } else {
        let default_settings = AppSettings::default();
        let content = serde_json::to_string_pretty(&default_settings).map_err(|e| e.to_string())?;
        fs::write(&file_path, content).map_err(|e| e.to_string())?;
        Ok(default_settings)
    }
}

#[tauri::command]
fn save_settings(app: tauri::AppHandle, settings: AppSettings) -> Result<(), String> {
    ensure_data_dir(&app)?;
    let file_path = get_settings_file(&app);
    let content = serde_json::to_string_pretty(&settings).map_err(|e| e.to_string())?;
    fs::write(&file_path, content).map_err(|e| e.to_string())
}

#[tauri::command]
fn open_in_editor(path: String, editor: String) -> Result<(), String> {
    let result = match editor.as_str() {
        "vscode" => Command::new("cmd").args(["/C", "code", &path]).spawn(),
        "cursor" => Command::new("cmd").args(["/C", "cursor", &path]).spawn(),
        "antigravity" => Command::new("cmd")
            .args(["/C", "antigravity", &path])
            .spawn(),
        _ => return Err(format!("Unknown editor: {}", editor)),
    };

    result.map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn open_in_explorer(path: String) -> Result<(), String> {
    Command::new("explorer")
        .arg(&path)
        .spawn()
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn get_app_data_path(app: tauri::AppHandle) -> Result<String, String> {
    let path = get_data_dir(&app);
    Ok(path.to_string_lossy().to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            load_projects,
            save_projects,
            load_settings,
            save_settings,
            open_in_editor,
            open_in_explorer,
            get_app_data_path,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
