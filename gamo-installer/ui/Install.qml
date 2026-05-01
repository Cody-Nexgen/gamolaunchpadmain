import QtQuick 2.15
import QtQuick.Controls 2.15
import QtQuick.Layouts 1.15

Rectangle {
    id: installPage
    color: "#0a0a0f"
    
    // Font loader
    FontLoader {
        id: interFont
        source: "qrc:/resources/fonts/Inter.ttf"
    }
    
    // REAL progress from Qt IFW (0.0 to 1.0)
    property real progress: 0
    property string statusText: "Preparing installation..."
    
    // Status messages based on REAL progress
    property var statusMessages: [
        { at: 0, text: "Preparing installation..." },
        { at: 0.1, text: "Extracting files..." },
        { at: 0.3, text: "Installing core components..." },
        { at: 0.6, text: "Creating shortcuts..." },
        { at: 0.8, text: "Configuring settings..." },
        { at: 0.95, text: "Finalizing setup..." }
    ]
    
    // Background particles - relative sizing
    Repeater {
        model: 15
        Rectangle {
            property real startX: Math.random() * installPage.width
            property real startY: Math.random() * installPage.height
            property real duration: 3000 + Math.random() * 4000
            
            x: startX
            y: startY
            width: installPage.width * 0.003 + Math.random() * installPage.width * 0.005
            height: width
            radius: width / 2
            color: "#8b5cf6"
            opacity: 0.1 + Math.random() * 0.2
            
            SequentialAnimation on opacity {
                loops: Animation.Infinite
                NumberAnimation { to: 0.3; duration: duration / 2; easing.type: Easing.InOutSine }
                NumberAnimation { to: 0.1; duration: duration / 2; easing.type: Easing.InOutSine }
            }
        }
    }
    
    // Content - relative sizing for DPI
    ColumnLayout {
        anchors.centerIn: parent
        spacing: installPage.height * 0.05
        width: installPage.width * 0.7
        
        // Logo placeholder (smaller)
        Rectangle {
            Layout.alignment: Qt.AlignHCenter
            Layout.preferredWidth: Math.min(installPage.width * 0.1, 80)
            Layout.preferredHeight: Layout.preferredWidth
            radius: Layout.preferredWidth / 2
            
            gradient: Gradient {
                GradientStop { position: 0.0; color: "#8b5cf6" }
                GradientStop { position: 1.0; color: "#6d28d9" }
            }
            
            Text {
                anchors.centerIn: parent
                text: "G"
                font.family: interFont.name
                font.pixelSize: parent.width * 0.5
                font.weight: Font.Bold
                color: "#ffffff"
            }
            
            SequentialAnimation on scale {
                loops: Animation.Infinite
                NumberAnimation { to: 1.05; duration: 1000; easing.type: Easing.InOutSine }
                NumberAnimation { to: 1.0; duration: 1000; easing.type: Easing.InOutSine }
            }
        }
        
        // Installing text
        Text {
            text: "Installing..."
            Layout.alignment: Qt.AlignHCenter
            font.family: interFont.name
            font.pixelSize: Math.min(installPage.width * 0.035, 28)
            font.weight: Font.DemiBold
            color: "#ffffff"
        }
        
        // Progress bar container - relative sizing
        Rectangle {
            Layout.alignment: Qt.AlignHCenter
            Layout.preferredWidth: parent.width
            Layout.preferredHeight: Math.max(installPage.height * 0.02, 12)
            radius: height / 2
            color: "#1a1a2e"
            
            // Progress fill - bound to REAL progress
            Rectangle {
                id: progressFill
                width: parent.width * progress
                height: parent.height
                radius: parent.radius
                
                gradient: Gradient {
                    orientation: Gradient.Horizontal
                    GradientStop { position: 0.0; color: "#8b5cf6" }
                    GradientStop { position: 0.5; color: "#a855f7" }
                    GradientStop { position: 1.0; color: "#c084fc" }
                }
                
                Behavior on width {
                    NumberAnimation { duration: 300; easing.type: Easing.OutQuad }
                }
                
                // Shimmer effect
                Rectangle {
                    id: shimmer
                    width: parent.width * 0.15
                    height: parent.height
                    radius: parent.radius
                    opacity: 0.3
                    visible: progress > 0 && progress < 1
                    
                    gradient: Gradient {
                        orientation: Gradient.Horizontal
                        GradientStop { position: 0.0; color: "transparent" }
                        GradientStop { position: 0.5; color: "#ffffff" }
                        GradientStop { position: 1.0; color: "transparent" }
                    }
                    
                    SequentialAnimation on x {
                        loops: Animation.Infinite
                        running: shimmer.visible
                        NumberAnimation { 
                            from: -shimmer.width
                            to: progressFill.width
                            duration: 1500 
                            easing.type: Easing.InOutQuad 
                        }
                        PauseAnimation { duration: 500 }
                    }
                }
            }
        }
        
        // Percentage - relative font size
        Text {
            text: Math.round(progress * 100) + "%"
            Layout.alignment: Qt.AlignHCenter
            font.family: interFont.name
            font.pixelSize: Math.min(installPage.width * 0.06, 48)
            font.weight: Font.Bold
            color: "#8b5cf6"
        }
        
        // Status text
        Text {
            id: statusLabel
            text: statusText
            Layout.alignment: Qt.AlignHCenter
            font.family: interFont.name
            font.pixelSize: Math.min(installPage.width * 0.018, 14)
            color: "#a0a0b0"
        }
    }
    
    // Connect to REAL Qt IFW progress
    Connections {
        target: installer
        
        function onProgressChanged() {
            // Get real progress (0.0 to 1.0)
            progress = installer.progress
            
            // Update status text based on real progress
            for (var i = statusMessages.length - 1; i >= 0; i--) {
                if (progress >= statusMessages[i].at) {
                    statusText = statusMessages[i].text
                    break
                }
            }
        }
        
        function onStatusChanged() {
            // Can also use installer.status for more detailed updates
            if (installer.status !== "") {
                statusText = installer.status
            }
        }
    }
}
