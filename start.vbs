Set objShell = CreateObject("WScript.Shell")
Set objFSO = CreateObject("Scripting.FileSystemObject")

' Проверка Node.js
On Error Resume Next
strNodePath = objShell.ExpandEnvironmentStrings("%ProgramFiles%") & "\nodejs\node.exe"
If Not objFSO.FileExists(strNodePath) Then
    strNodePath = objShell.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\nodejs\node.exe"
End If

If Not objFSO.FileExists(strNodePath) Then
    MsgBox "Node.js не установлен!" & vbCrLf & vbCrLf & _
           "Пожалуйста, установите Node.js с сайта:" & vbCrLf & _
           "https://nodejs.org/" & vbCrLf & vbCrLf & _
           "После установки перезапустите этот файл.", _
           vbCritical, "Ошибка"
    WScript.Quit
End If

' Запуск в скрытом режиме
objShell.CurrentDirectory = objFSO.GetParentFolderName(WScript.ScriptFullName)
objShell.Run "cmd /c ""Запустить приложение.bat""", 0, False

' Открыть браузер через 3 секунды
WScript.Sleep 3000
objShell.Run "http://localhost:3000"
