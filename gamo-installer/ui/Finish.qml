import QtQuick 2.15
import QtQuick.Controls 2.15
import QtQuick.Layouts 1.15

Rectangle {
    id: finishPage
    color: "#0a0a0f"
    
    // Font loader
    FontLoader {
        id: interFont
        source: "qrc:/resources/fonts/Inter.ttf"
    }
    
    property bool showContent: false
    
    Component.onCompleted: {
        showContent = true
    }
    
    // Background glow - relative sizing
    Rectangle {
        anchors.centerIn: parent
        width: Math.min(finishPage.width, finishPage.height) * 0.5
        height: width
        radius: width / 2
        color: "#8b5cf6"
        opacity: 0.1
        
        SequentialAnimation on scale {
            loops: Animation.Infinite
            NumberAnimation { to: 1.2; duration: 2000; easing.type: Easing.InOutSine }
            NumberAnimation { to: 1.0; duration: 2000; easing.type: Easing.InOutSine }
        }
    }
    
    // Content - relative sizing for DPI
    ColumnLayout {
        anchors.centerIn: parent
        spacing: finishPage.height * 0.04
        opacity: showContent ? 1 : 0
        scale: showContent ? 1 : 0.8
        
        Behavior on opacity {
            NumberAnimation { duration: 600; easing.type: Easing.OutQuad }
        }
        Behavior on scale {
            NumberAnimation { duration: 600; easing.type: Easing.OutBack }
        }
        
        // Checkmark circle - relative sizing
        Rectangle {
            id: checkCircle
            Layout.alignment: Qt.AlignHCenter
            Layout.preferredWidth: Math.min(finishPage.width * 0.15, 120)
            Layout.preferredHeight: Layout.preferredWidth
            radius: Layout.preferredWidth / 2
            color: "transparent"
            border.width: Layout.preferredWidth * 0.033
            border.color: "#8b5cf6"
            
            // Checkmark icon
            Text {
                anchors.centerIn: parent
                text: "✓"
                font.pixelSize: parent.width * 0.5
                font.weight: Font.Bold
                color: "#8b5cf6"
                opacity: showContent ? 1 : 0
                
                Behavior on opacity {
                    NumberAnimation { duration: 800; easing.type: Easing.OutQuad }
                }
            }
        }
        
        // Success text
        Text {
            text: "Installation Complete!"
            Layout.alignment: Qt.AlignHCenter
            font.family: interFont.name
            font.pixelSize: Math.min(finishPage.width * 0.04, 32)
            font.weight: Font.Bold
            color: "#ffffff"
        }
        
        Text {
            text: "Gamo Launchpad has been installed successfully."
            Layout.alignment: Qt.AlignHCenter
            font.family: interFont.name
            font.pixelSize: Math.min(finishPage.width * 0.02, 16)
            color: "#a0a0b0"
        }
        
        // Spacer
        Item { Layout.preferredHeight: finishPage.height * 0.04 }
        
        // Buttons row
        RowLayout {
            Layout.alignment: Qt.AlignHCenter
            spacing: finishPage.width * 0.02
            
            // Launch button
            Rectangle {
                id: launchButton
                Layout.preferredWidth: Math.min(finishPage.width * 0.25, 200)
                Layout.preferredHeight: Math.min(finishPage.height * 0.08, 52)
                radius: height / 2
                
                gradient: Gradient {
                    orientation: Gradient.Horizontal
                    GradientStop { position: 0.0; color: "#8b5cf6" }
                    GradientStop { position: 1.0; color: "#a855f7" }
                }
                
                scale: launchMouseArea.containsMouse ? 1.05 : 1.0
                Behavior on scale {
                    NumberAnimation { duration: 150; easing.type: Easing.OutQuad }
                }
                
                Text {
                    anchors.centerIn: parent
                    text: "Launch App"
                    font.family: interFont.name
                    font.pixelSize: parent.height * 0.3
                    font.weight: Font.DemiBold
                    color: "#ffffff"
                }
                
                MouseArea {
                    id: launchMouseArea
                    anchors.fill: parent
                    hoverEnabled: true
                    cursorShape: Qt.PointingHandCursor
                    onClicked: {
                        installer.executeDetached("@TargetDir@/GamoLaunchpad.exe")
                        gui.clickButton(buttons.FinishButton)
                    }
                }
            }
            
            // Close button
            Rectangle {
                id: closeButton
                Layout.preferredWidth: Math.min(finishPage.width * 0.15, 120)
                Layout.preferredHeight: Math.min(finishPage.height * 0.08, 52)
                radius: height / 2
                color: "transparent"
                border.width: 2
                border.color: "#8b5cf6"
                
                scale: closeMouseArea.containsMouse ? 1.05 : 1.0
                Behavior on scale {
                    NumberAnimation { duration: 150; easing.type: Easing.OutQuad }
                }
                
                Text {
                    anchors.centerIn: parent
                    text: "Close"
                    font.family: interFont.name
                    font.pixelSize: parent.height * 0.3
                    font.weight: Font.DemiBold
                    color: "#8b5cf6"
                }
                
                MouseArea {
                    id: closeMouseArea
                    anchors.fill: parent
                    hoverEnabled: true
                    cursorShape: Qt.PointingHandCursor
                    onClicked: {
                        gui.clickButton(buttons.FinishButton)
                    }
                }
            }
        }
    }
    
    // Confetti particles - relative sizing
    Repeater {
        model: 20
        Rectangle {
            property real startX: Math.random() * finishPage.width
            property real startY: -finishPage.height * 0.03
            property real targetY: finishPage.height * 1.05
            property real duration: 2000 + Math.random() * 2000
            property real wobble: finishPage.width * 0.05 * (Math.random() - 0.5)
            
            x: startX
            y: startY
            width: finishPage.width * 0.008 + Math.random() * finishPage.width * 0.008
            height: width
            radius: Math.random() > 0.5 ? width / 2 : 0
            rotation: Math.random() * 360
            color: ["#8b5cf6", "#a855f7", "#c084fc", "#e879f9"][Math.floor(Math.random() * 4)]
            opacity: showContent ? 0.8 : 0
            
            SequentialAnimation on y {
                running: showContent
                PauseAnimation { duration: Math.random() * 500 }
                NumberAnimation { 
                    to: targetY
                    duration: duration
                    easing.type: Easing.InQuad
                }
            }
            
            SequentialAnimation on rotation {
                running: showContent
                loops: Animation.Infinite
                NumberAnimation { to: rotation + 360; duration: duration }
            }
        }
    }
}
