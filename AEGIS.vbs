Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = dir
Set lnk = sh.CreateShortcut(sh.SpecialFolders("Desktop") & "\AEGIS 4D SOC.lnk")
lnk.TargetPath = WScript.ScriptFullName
lnk.WorkingDirectory = dir
lnk.IconLocation = dir & "\sentinel.ico"
lnk.Save
If sh.Run("cmd /c where node", 0, True) <> 0 Then
  MsgBox "Install Node.js LTS (nodejs.org), then double-click again.", 48, "AEGIS 4D SOC"
  WScript.Quit
End If
If Not fso.FileExists(dir & "\.data\ready") Then MsgBox "First run: setup takes 5-10 minutes and needs internet. The app opens automatically.", 64, "AEGIS 4D SOC"
code = sh.Run("cmd /c (if not exist node_modules\.installed (npm install --no-audit --no-fund && type nul > node_modules\.installed)) > sentinel.log 2>&1 && node launcher.mjs >> sentinel.log 2>&1", 0, True)
If code <> 0 Then MsgBox "Something went wrong. See sentinel.log", 16, "AEGIS 4D SOC": sh.Run "notepad sentinel.log"
