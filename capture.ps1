Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class LiveView{
[DllImport("user32.dll")]public static extern bool PrintWindow(IntPtr h,IntPtr dc,int flags);
[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out System.Drawing.Rectangle rect);
[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();
}
"@ -ReferencedAssemblies System.Drawing
[void][LiveView]::SetProcessDPIAware()
