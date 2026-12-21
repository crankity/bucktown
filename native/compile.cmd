@echo off
cd /d "%~dp0.."
if not exist build mkdir build
for /f "usebackq tokens=*" %%i in (`"%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath`) do set "VSROOT=%%i"
call "%VSROOT%\VC\Auxiliary\Build\vcvars64.bat" >nul
if errorlevel 1 exit /b 1
cl /nologo /std:c++20 /EHsc /MT /O2 /LD native\Capture.cpp /Fo:build\Capture.obj /link /implib:build\Capture.lib /out:build\ChatCapture.dll windowsapp.lib d3d11.lib user32.lib
