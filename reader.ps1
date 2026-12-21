param([double]$left=80.5,[double]$top=19,[double]$width=18.5,[double]$height=78,[int]$photoLeft=6,[int]$diameter=26,[int]$photoOffset=0)
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
. "$PSScriptRoot\capture.ps1"
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Visibility {
 [DllImport("user32.dll")]public static extern IntPtr WindowFromPoint(System.Drawing.Point p);
 [DllImport("user32.dll")]public static extern IntPtr GetAncestor(IntPtr h,int mode);
}
"@ -ReferencedAssemblies System.Drawing
$engine=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]::TryCreateFromUserProfileLanguages()
$null=[Windows.Graphics.Imaging.SoftwareBitmap,Windows.Foundation,ContentType=WindowsRuntime]
$null=[Windows.Media.Ocr.OcrResult,Windows.Foundation,ContentType=WindowsRuntime]
$task=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {$_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetGenericArguments().Count -eq 1} | Select-Object -First 1
function Read-Panel($img){
 $dest=New-Object Drawing.Bitmap ($img.Width*2),($img.Height*2)
 $g=[Drawing.Graphics]::FromImage($dest)
 $g.DrawImage($img,0,0,$dest.Width,$dest.Height)
 if($diameter -gt 0){$g.FillRectangle([Drawing.Brushes]::Black,0,0,(($photoLeft+$diameter)*2),$dest.Height)}
 $g.Dispose()
 $bits=$dest.LockBits([Drawing.Rectangle]::new(0,0,$dest.Width,$dest.Height),'ReadOnly','Format32bppArgb')
 $bytes=New-Object byte[] ($bits.Stride*$dest.Height)
 [Runtime.InteropServices.Marshal]::Copy($bits.Scan0,$bytes,0,$bytes.Length)
 $dest.UnlockBits($bits)
 $soft=[Windows.Graphics.Imaging.SoftwareBitmap]::new(87,$dest.Width,$dest.Height,0)
 $soft.CopyFromBuffer([System.Runtime.InteropServices.WindowsRuntime.WindowsRuntimeBufferExtensions]::AsBuffer($bytes))
 $result=$task.MakeGenericMethod([Windows.Media.Ocr.OcrResult]).Invoke($null,@($engine.RecognizeAsync($soft))).GetAwaiter().GetResult()
 $soft.Dispose()
 $dest.Dispose()
 $icons=@()
 foreach($row in @($result.Lines | ForEach-Object {$_})){
  $icon=''
  $bounds=@($row.Words | ForEach-Object {$_.BoundingRect})[0]
  $y=[int](($bounds.Y+$bounds.Height/2)/2-$diameter/2+$photoOffset)
  if($diameter -ge 12 -and $y -ge 0 -and $y+$diameter -le $img.Height -and $photoLeft+$diameter -le $img.Width){
   $rect=[Drawing.Rectangle]::new($photoLeft,$y,$diameter,$diameter)
   $photo=$img.Clone($rect,$img.PixelFormat)
   $colors=@{}
   for($iy=3;$iy -lt $diameter-2;$iy+=3){for($ix=3;$ix -lt $diameter-2;$ix+=3){
    $pix=$photo.GetPixel($ix,$iy)
    $colors[($pix.ToArgb() -band 0xf0f0f0)]=1
   }}
   if($colors.Count -ge 6){
    $ms=[IO.MemoryStream]::new()
    $photo.Save($ms,[Drawing.Imaging.ImageFormat]::Png)
    $icon=[Convert]::ToBase64String($ms.ToArray())
    $ms.Dispose()
   }
   $photo.Dispose()
  }
  $icons+=$icon
 }
 return @{lines=(@($result.Lines | ForEach-Object {$_.Text}) -join "`n");icons=$icons}
}
$native=Test-Path "$PSScriptRoot\build\ChatCapture.dll"
if($native){
$lib=Join-Path $PSScriptRoot 'build\ChatCapture.dll'
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class ChatWindow {
 [DllImport(@"$lib")] public static extern int ReadChat(IntPtr h,double left,double top,int width,int height,IntPtr data);
}
"@
}
while($true){
 try{
 $p=Get-Process -Name 'TikTok LIVE Studio' | Where-Object {$_.MainWindowHandle -ne 0} | Select-Object -First 1
 if(!$p){throw 'Open LIVE Studio first'}
 $h=$p.MainWindowHandle
 $r=New-Object Drawing.Rectangle
 [void][LiveView]::GetWindowRect($h,[ref]$r)
 $w=$r.Width-$r.X
 $ht=$r.Height-$r.Y
 $x=[int]($r.X+$w*$left/100)
 $y=[int]($r.Y+$ht*$top/100)
 $cw=[int]($w*$width/100)
 $ch=[int]($ht*$height/100)
 $img=New-Object Drawing.Bitmap $cw,$ch
 $method='Screen'
 if($native){
  $bits=$img.LockBits([Drawing.Rectangle]::new(0,0,$cw,$ch),'WriteOnly','Format32bppRgb')
  try{$rc=[ChatWindow]::ReadChat($h,$left,$top,$cw,$ch,$bits.Scan0)}finally{$img.UnlockBits($bits)}
  if($rc -eq -2){$img.Dispose();throw 'Restore Studio. It can stay behind another window.'}
  if($rc -eq 0){$img.Dispose();continue}
  if($rc -eq 1){$method='Window'}
 }
 if($method -eq 'Screen'){
  foreach($xx in 0.05,0.5,0.95){foreach($yy in 0.02,0.25,0.5,0.75,0.98){
   $pt=[Drawing.Point]::new([int]($x+$xx*$cw),[int]($y+$yy*$ch))
   if([Visibility]::GetAncestor([Visibility]::WindowFromPoint($pt),2) -ne $h){$img.Dispose();throw 'Window capture unavailable. Uncover Studio chat.'}
  }}
  $g=[Drawing.Graphics]::FromImage($img)
  try{$g.CopyFromScreen($x,$y,0,0,$img.Size)}finally{$g.Dispose()}
 }
 try{$lines=Read-Panel $img}finally{$img.Dispose()}
 $lines.method=$method
 $lines | ConvertTo-Json -Compress
 }catch{@{error=$_.Exception.Message} | ConvertTo-Json -Compress}
 Start-Sleep -Milliseconds 550
}
