Set WshShell = CreateObject("WScript.Shell")
' Set SILENT_MODE=1 so the launcher doesn't try to open browser windows repeatedly
WshShell.Environment("PROCESS")("SILENT_MODE") = "1"
' Run start.bat hidden (0)
WshShell.Run chr(34) & "start.bat" & chr(34), 0
Set WshShell = Nothing
