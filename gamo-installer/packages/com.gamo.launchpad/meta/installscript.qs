// Gamo Launchpad Installer Script
// Clean installation logic - Qt IFW handles uninstaller registration automatically

function Component() {
    // Constructor - hide wizard pages for streamlined experience
    installer.setDefaultPageVisible(QInstaller.Introduction, false);
    installer.setDefaultPageVisible(QInstaller.TargetDirectory, false);
    installer.setDefaultPageVisible(QInstaller.ComponentSelection, false);
    installer.setDefaultPageVisible(QInstaller.LicenseCheck, false);
    installer.setDefaultPageVisible(QInstaller.StartMenuSelection, false);
    installer.setDefaultPageVisible(QInstaller.ReadyForInstallation, false);
}

Component.prototype.createOperations = function() {
    // Let Qt IFW extract files automatically
    component.createOperations();
    
    if (systemInfo.productType === "windows") {
        // Create desktop shortcut
        component.addOperation(
            "CreateShortcut",
            "@TargetDir@/GamoLaunchpad.exe",
            "@DesktopDir@/Gamo Launchpad.lnk",
            "workingDirectory=@TargetDir@",
            "iconPath=@TargetDir@/GamoLaunchpad.exe",
            "iconId=0",
            "description=Browse without limits"
        );
        
        // Create Start Menu shortcut
        component.addOperation(
            "CreateShortcut",
            "@TargetDir@/GamoLaunchpad.exe",
            "@StartMenuDir@/Gamo Launchpad.lnk",
            "workingDirectory=@TargetDir@",
            "iconPath=@TargetDir@/GamoLaunchpad.exe",
            "iconId=0",
            "description=Browse without limits"
        );
        
        // NOTE: Do NOT manually register uninstaller - Qt IFW handles this automatically
        // Adding manual registry entries can cause duplicate entries or broken uninstall
    }
}

// Controller for UI flow
function Controller() {
    installer.setDefaultPageVisible(QInstaller.Introduction, false);
    installer.setDefaultPageVisible(QInstaller.ComponentSelection, false);
    installer.setDefaultPageVisible(QInstaller.LicenseCheck, false);
}

Controller.prototype.IntroductionPageCallback = function() {
    gui.clickButton(buttons.NextButton);
}

Controller.prototype.TargetDirectoryPageCallback = function() {
    gui.clickButton(buttons.NextButton);
}

Controller.prototype.ComponentSelectionPageCallback = function() {
    gui.clickButton(buttons.NextButton);
}

Controller.prototype.ReadyForInstallationPageCallback = function() {
    gui.clickButton(buttons.NextButton);
}

Controller.prototype.FinishedPageCallback = function() {
    // Offer to launch the app
    var checkBox = gui.currentPageWidget().LaunchAppCheckBox;
    if (checkBox) {
        checkBox.checked = true;
    }
}
