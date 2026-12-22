param([double]$left=80.5,[double]$top=19,[double]$width=18.5,[double]$height=78,[int]$photoLeft=6,[int]$diameter=26,[int]$photoOffset=0)
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
. "$PSScriptRoot\capture.ps1"
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type @"
using System;
using System.Runtime.InteropServices;
// Find the profile circles before OCR. Studio may expose no text at all for
// an emoji display name, and Windows OCR does not return rows in screen order.
public class ChatBand {
 public int Y, X, End;
 public bool Muted;
 static int Delta(System.Drawing.Color a,System.Drawing.Color b){
  return Math.Max(Math.Abs(a.R-b.R),Math.Max(Math.Abs(a.G-b.G),Math.Abs(a.B-b.B)));
 }
 public static ChatBand[] Find(System.Drawing.Bitmap img,int left,int d){
  var all=new System.Collections.Generic.List<ChatBand>();
  int x=left+d/2, start=-1;
  if(d<12||left+d+12>=img.Width)return all.ToArray();
  for(int y=0;y<=img.Height;y++){
   int n=0;
   if(y<img.Height){
    var bg=img.GetPixel(left,y);
    for(int i=x-d/4;i<=x+d/4;i+=2)
     if(Delta(img.GetPixel(i,y),bg)>10)n++;
   }
   if(n>=Math.Max(2,d/9)){if(start<0)start=y;continue;}
   if(start<0)continue;
   int h=y-start,cy=start+h/2;start=-1;
   if(h<d*.56||h>d*1.25||cy<d/2||cy+d/2>=img.Height)continue;
   var b=new ChatBand{Y=cy,X=left+d+Math.Max(2,d/5)};
   if(b.X>=img.Width-3)continue;
   var back=img.GetPixel(left,cy);
   int bright=0,ink=0;
   for(int i=b.X;i<img.Width-2;i++){
    bool used=false;int red=0,white=0;
    for(int j=cy-d/3;j<=cy+d/3;j++){
     var c=img.GetPixel(i,j);
     if(c.R>100&&c.R>c.G*2&&c.R>c.B*1.4)red++;
     if(Delta(c,back)>21){used=true;if(c.R>188&&c.G>188&&c.B>188)white++;}
    }
    if((red>=d/3&&i>b.X+4)||(b.End>0&&i-b.End>d*.32))break;
    if(used){b.End=i+1;bright+=white;ink++;}
   }
   b.Muted=ink>1&&bright<Math.Max(5,ink/2);
   all.Add(b);
  }
  return all.ToArray();
 }
}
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
 $size=if($diameter -ge 12){$diameter}else{26}
 $g.FillRectangle([Drawing.Brushes]::Black,0,0,(($photoLeft+$size)*2),$dest.Height)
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
 # Keep absolute coordinates. A join on the right is not a second username.
 $words=@(foreach($line in $result.Lines){
  foreach($word in $line.Words){
   $box=$word.BoundingRect
   [pscustomobject]@{text=$word.Text;x=[int]($box.X/2);y=[int](($box.Y+$box.Height/2)/2)}
  }
 })
 $bands=@([ChatBand]::Find($img,$photoLeft,$size))
 $cards=@()
 for($i=0;$i -lt $bands.Count;$i++){
  $b=$bands[$i]
  if(!$b.Muted -or $b.End -le $b.X){continue}
  $limit=if($i+1 -lt $bands.Count){$bands[$i+1].Y-$size*.54}else{$img.Height}
  $head=@($words | Where-Object {[math]::Abs($_.y-$b.Y) -lt $size*.39 -and $_.x -ge $b.X-2} | Sort-Object x)
  $user=($head | Where-Object {$_.x -lt $b.End} | ForEach-Object {$_.text}) -join ' '
  $side=($head | Where-Object {$_.x -ge $b.End} | ForEach-Object {$_.text}) -join ' '
  $body=@($words | Where-Object {$_.y -ge $b.Y+$size*.39 -and $_.y -lt $limit -and $_.x -ge $b.X-3})
  $text=@()
  $lastY=$b.Y
  while($body.Count){
   $first=($body | Sort-Object y)[0].y
   if($first-$lastY -gt $size*1.03){break}
   $lastY=$first
   $text+=($body | Where-Object {$_.y -lt $first+$size*.38} | Sort-Object x | ForEach-Object {$_.text}) -join ' '
   $body=@($body | Where-Object {$_.y -ge $first+$size*.38})
  }
  $icon=''
  if($diameter -ge 12){$icon=Get-ChatPng $img $photoLeft ($b.Y-[int]($diameter/2)+$photoOffset) $diameter $diameter}
  $label=''
  if(!$user -and $b.End-$b.X -le $size*3){$label=Get-ChatPng $img $b.X ($b.Y-[int]($size*.35)) ($b.End-$b.X) ([int]($size*.7))}
  $cards+=@{user=$user;side=$side;body=($text -join ' ');icon=$icon;label=$label}
 }
 return @{cards=$cards}
}
function Get-ChatPng($img,[int]$x,[int]$y,[int]$w,[int]$h){
 if($x -lt 0 -or $y -lt 0 -or $w -le 0 -or $h -le 0 -or $x+$w -gt $img.Width -or $y+$h -gt $img.Height){return ''}
 $photo=$img.Clone([Drawing.Rectangle]::new($x,$y,$w,$h),$img.PixelFormat)
 $ms=[IO.MemoryStream]::new()
 try{
  $photo.Save($ms,[Drawing.Imaging.ImageFormat]::Png)
  return [Convert]::ToBase64String($ms.ToArray())
 }finally{$ms.Dispose();$photo.Dispose()}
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
 $lines | ConvertTo-Json -Depth 4 -Compress
 }catch{@{error=$_.Exception.Message} | ConvertTo-Json -Compress}
 Start-Sleep -Milliseconds 550
}