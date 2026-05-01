// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::Manager;
use std::process::Command;
use std::path::PathBuf;

#[tauri::command]
async fn install_gamo(app: tauri::AppHandle) -> Result<String, String> {
    // 1. Resolve path to embedded MSI
    let resource_dir = app.path().resource_dir()
        .map_err(|e| format!("Failed to get resource dir: {}", e))?;
    
    let paths_to_check = vec![
        resource_dir.join("resources").join("gamo_setup.msi"),
        resource_dir.join("gamo_setup.msi"),
    ];

    let mut source_path = PathBuf::new();
    let mut found = false;

    for path in paths_to_check {
        if path.exists() {
            source_path = path;
            found = true;
            break;
        }
    }

    if !found {
        return Err(format!("Installer MSI not found. Checked in: {:?}", resource_dir));
    }

    // 2. Copy to TEMP directory
    // Error 1619 often happens because msiexec can't read from the restricted Program Files location
    // or has trouble with weird paths. Copying to TEMP is the standard fix.
    let temp_dir = std::env::temp_dir();
    let dest_path = temp_dir.join("gamo_setup_temp.msi");

    std::fs::copy(&source_path, &dest_path)
        .map_err(|e| format!("Failed to copy MSI to temp: {}", e))?;

    // 3. Run msiexec on the TEMP file
    let path_str = dest_path.to_string_lossy().to_string();

    let output = Command::new("msiexec")
        .arg("/i")
        .arg(&path_str)
        .arg("/qn") // Silent mode - no UI, progress tracking via app
        .arg("/norestart")
        .output()
        .map_err(|e| format!("Failed to launch msiexec: {}", e))?;

    if output.status.success() {
        Ok("Installation completed successfully".to_string())
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr);
        Err(format!("Installer failed (Code {:?}). Error: {}", output.status.code(), stderr))
    }
}

#[tauri::command]
fn close_app(app: tauri::AppHandle) {
    app.exit(0);
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![install_gamo, close_app])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
