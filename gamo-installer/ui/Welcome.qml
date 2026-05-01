import QtQuick 2.15
import QtQuick.Controls 2.15
import QtQuick.Layouts 1.15

Rectangle {
    id: welcomePage
    color: "#0a0a0f"
    
    // Font loader for Inter
    FontLoader {
        id: interFont
        source: "qrc:/resources/fonts/Inter.ttf"
    }
    
    // Slideshow - using placeholder colors for now
    property var slideColors: ["#1a0a2e", "#0a1a2e", "#2e0a1a"]
    property int currentSlide: 0
    
    // Background - gradient placeholder (optimized for performance)
    Rectangle {
        id: slideBackground
        anchors.fill: parent
        
        gradient: Gradient {
            GradientStop { position: 0.0; color: slideColors[currentSlide] }
            GradientStop { position: 1.0; color: "#0a0a0f" }
        }
        
        Behavior on gradient {
            PropertyAnimation { duration: 500; easing.type: Easing.InOutQuad }
        }
    }
    
    // Slide timer
    Timer {
        interval: 4000
        running: true
        repeat: true
        onTriggered: {
            currentSlide = (currentSlide + 1) % slideColors.length
        }
    }
    
    // Content container - using anchors for DPI scaling
    ColumnLayout {
        anchors.centerIn: parent
        anchors.margins: parent.width * 0.1  // Relative margins
        spacing: parent.height * 0.04  // Relative spacing
        
        // Logo placeholder
        Rectangle {
            id: logo
            Layout.alignment: Qt.AlignHCenter
            Layout.preferredWidth: Math.min(parent.width * 0.15, 120)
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
            
            // Subtle float animation
            SequentialAnimation on y {
                loops: Animation.Infinite
                NumberAnimation { to: -8; duration: 2000; easing.type: Easing.InOutSine }
                NumberAnimation { to: 0; duration: 2000; easing.type: Easing.InOutSine }
            }
        }
        
        // Title - relative font size
        Text {
            text: "Gamo Launchpad"
            Layout.alignment: Qt.AlignHCenter
            font.family: interFont.name
            font.pixelSize: Math.min(welcomePage.width * 0.05, 42)
            font.weight: Font.Bold
            color: "#ffffff"
        }
        
        // Tagline
        Text {
            text: "Browse Without Limits"
            Layout.alignment: Qt.AlignHCenter
            font.family: interFont.name
            font.pixelSize: Math.min(welcomePage.width * 0.025, 18)
            font.weight: Font.Normal
            color: "#a0a0b0"
            opacity: 0.8
        }
        
        // Spacer
        Item { Layout.preferredHeight: welcomePage.height * 0.06 }
        
        // Install button - relative sizing
        Rectangle {
            id: installButton
            Layout.alignment: Qt.AlignHCenter
            Layout.preferredWidth: Math.min(welcomePage.width * 0.3, 240)
            Layout.preferredHeight: Math.min(welcomePage.height * 0.08, 56)
            radius: height / 2
            
            gradient: Gradient {
                orientation: Gradient.Horizontal
                GradientStop { position: 0.0; color: "#8b5cf6" }
                GradientStop { position: 1.0; color: "#a855f7" }
            }
            
            scale: buttonMouseArea.containsMouse ? 1.05 : 1.0
            Behavior on scale {
                NumberAnimation { duration: 150; easing.type: Easing.OutQuad }
            }
            
            Text {
                anchors.centerIn: parent
                text: "Install"
                font.family: interFont.name
                font.pixelSize: parent.height * 0.32
                font.weight: Font.DemiBold
                color: "#ffffff"
            }
            
            MouseArea {
                id: buttonMouseArea
                anchors.fill: parent
                hoverEnabled: true
                cursorShape: Qt.PointingHandCursor
                onClicked: {
                    installer.setValue("StartInstall", true)
                    gui.clickButton(buttons.NextButton)
                }
            }
        }
    }
    
    // Slide indicators - relative positioning
    Row {
        anchors.bottom: parent.bottom
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottomMargin: parent.height * 0.06
        spacing: parent.width * 0.015
        
        Repeater {
            model: slideColors.length
            Rectangle {
                width: currentSlide === index ? parent.parent.width * 0.03 : parent.parent.width * 0.01
                height: parent.parent.width * 0.01
                radius: height / 2
                color: currentSlide === index ? "#8b5cf6" : "#3a3a4a"
                
                Behavior on width {
                    NumberAnimation { duration: 300; easing.type: Easing.OutQuad }
                }
            }
        }
    }
    
    // Version text
    Text {
        anchors.bottom: parent.bottom
        anchors.right: parent.right
        anchors.margins: parent.width * 0.025
        text: "v0.1.0"
        font.family: interFont.name
        font.pixelSize: Math.min(parent.width * 0.015, 12)
        color: "#505060"
    }
}
