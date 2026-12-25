; The Windows installer. Installs for the person who runs it, so it needs no administrator password.
; Progress is kept apart from the app (in AppData\Local\Arabic lab), so updating or removing the app leaves it alone.
#ifndef BuildNum
  #define BuildNum "1"
#endif
[Setup]
AppId={{6B0E4C0A-6E0B-4B7E-9C55-2F1D8F3A7C41}
AppName=Arabic lab
AppVersion=1.{#BuildNum}
AppPublisher=Arabic lab
DefaultDirName={localappdata}\Programs\Arabic lab
DisableProgramGroupPage=yes
DisableDirPage=yes
PrivilegesRequired=lowest
MinVersion=10.0.17763
SetupIconFile=app.ico
UninstallDisplayIcon={app}\Arabic lab.exe
OutputDir=build
OutputBaseFilename=Arabic-lab-Windows-Setup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
CloseApplications=yes
[Tasks]
Name: desktopicon; Description: "Put a shortcut on the desktop"
[InstallDelete]
Type: filesandordirs; Name: "{app}\web"
[Files]
Source: "build\app\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion
Source: "app.ico"; DestDir: "{app}"; Flags: ignoreversion
[Icons]
; The ID lets Windows show the study reminder as coming from this app (Reminders in Program.cs).
Name: "{autoprograms}\Arabic lab"; Filename: "{app}\Arabic lab.exe"; AppUserModelID: "ArabicLab.App"
Name: "{autodesktop}\Arabic lab"; Filename: "{app}\Arabic lab.exe"; AppUserModelID: "ArabicLab.App"; Tasks: desktopicon
; The name and picture Windows shows on the study reminder. Clicking it opens this address, which opens the app.
[Registry]
Root: HKCU; Subkey: "Software\Classes\AppUserModelId\ArabicLab.App"; ValueType: string; ValueName: "DisplayName"; ValueData: "Arabic lab"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Classes\AppUserModelId\ArabicLab.App"; ValueType: string; ValueName: "IconUri"; ValueData: "{app}\app.ico"
Root: HKCU; Subkey: "Software\Classes\arabiclab"; ValueType: string; ValueData: "URL:Arabic lab"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Classes\arabiclab"; ValueType: string; ValueName: "URL Protocol"; ValueData: ""
Root: HKCU; Subkey: "Software\Classes\arabiclab\shell\open\command"; ValueType: string; ValueData: """{app}\Arabic lab.exe"""
[Run]
Filename: "{app}\Arabic lab.exe"; Description: "Open Arabic lab"; Flags: nowait postinstall skipifsilent
