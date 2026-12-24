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
[Icons]
Name: "{autoprograms}\Arabic lab"; Filename: "{app}\Arabic lab.exe"
Name: "{autodesktop}\Arabic lab"; Filename: "{app}\Arabic lab.exe"; Tasks: desktopicon
[Run]
Filename: "{app}\Arabic lab.exe"; Description: "Open Arabic lab"; Flags: nowait postinstall skipifsilent
