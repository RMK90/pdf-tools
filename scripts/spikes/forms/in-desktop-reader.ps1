<#
  Fills the made forms in Acrobat and reads back what it makes of them (docs/studies/forms.md). A test tool for a
  computer that has Acrobat, like scripts/word/open-in-word.ps1: nothing of the product uses it.

    powershell -File scripts/spikes/forms/in-desktop-reader.ps1 -Folder <folder with made/> [-Only <form>]

  By the owner's rule: copies with the read-only mark, nothing saved, no setting changed, closed afterwards. It
  refuses to start while Acrobat is open. A window that Acrobat puts up is written down and closed.
  Keys go to the window of Acrobat alone, as messages, so nothing is ever typed into another program.
#>
param([Parameter(Mandatory)][string]$Folder, [string]$Only = '')
$ErrorActionPreference = 'Stop'
if (Get-Process Acrobat, AcroRd32 -ErrorAction SilentlyContinue) { throw 'Acrobat is open. This script starts and ends its own.' }

Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System; using System.Collections.Generic; using System.Drawing; using System.Runtime.InteropServices; using System.Text; using System.Threading;
public static class ReaderWindows {
  public delegate bool Each(IntPtr window, IntPtr data);
  [DllImport("user32.dll")] static extern bool EnumWindows(Each each, IntPtr data);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr parent, Each each, IntPtr data);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window, out uint process);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr window, StringBuilder text, int most);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr window, StringBuilder text, int most);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr PostMessage(IntPtr window, uint message, IntPtr a, IntPtr b);
  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr window, IntPtr after, int x, int y, int w, int h, uint flags);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr window, out Rect rect);
  [DllImport("user32.dll")] static extern bool PrintWindow(IntPtr window, IntPtr dc, uint flags);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  public struct Rect { public int L, T, R, B; }
  public static readonly List<string> Seen = new List<string>();
  static Timer timer; static uint own; static int busy;
  static string Text(IntPtr w) { var s = new StringBuilder(1000); GetWindowText(w, s, 1000); return s.ToString(); }
  static string Kind(IntPtr w) { var s = new StringBuilder(300); GetClassName(w, s, 300); return s.ToString(); }
  public static void Watch(int process) { own = (uint)process; timer = new Timer(_ => Look(), null, 300, 400); }
  static void Look() {
    if (Interlocked.Exchange(ref busy, 1) == 1) return;
    try { EnumWindows((window, data) => {
      uint process; GetWindowThreadProcessId(window, out process);
      if (process != own || !IsWindowVisible(window) || Kind(window) != "#32770") return true;
      var parts = new List<string>(); parts.Add(Text(window));
      EnumChildWindows(window, (child, more) => { var t = Text(child); if (t != "") parts.Add(t); return true; }, IntPtr.Zero);
      lock (Seen) Seen.Add(string.Join(" | ", parts));
      PostMessage(window, 0x0010, IntPtr.Zero, IntPtr.Zero);
      return true; }, IntPtr.Zero); } finally { busy = 0; }
  }
  public static IntPtr Frame(int process) {
    IntPtr found = IntPtr.Zero;
    EnumWindows((window, data) => { uint p; GetWindowThreadProcessId(window, out p);
      if (p == (uint)process && Kind(window) == "AcrobatSDIWindow") found = window; return true; }, IntPtr.Zero);
    return found;
  }
  /* The last one is the page itself. */
  public static IntPtr PageView(IntPtr main) {
    IntPtr found = IntPtr.Zero;
    EnumChildWindows(main, (child, data) => { if (Kind(child) == "AVL_AVView" && Text(child) == "AVPageView") found = child; return true; }, IntPtr.Zero);
    return found;
  }
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr window, int how);
  /* Behind all other windows, and never in front. */
  public static void Behind(IntPtr window, int width, int height) { ShowWindow(window, 4); SetWindowPos(window, new IntPtr(1), 0, 0, width, height, 0x0010); }
  public static void Key(IntPtr window, int key) { PostMessage(window, 0x0100, new IntPtr(key), new IntPtr(1)); PostMessage(window, 0x0101, new IntPtr(key), new IntPtr(unchecked((int)0xC0000001))); }
  public static void Letter(IntPtr window, char letter) { PostMessage(window, 0x0102, new IntPtr(letter), new IntPtr(1)); }
  public static string Picture(IntPtr window, string path) {
    Rect r; GetWindowRect(window, out r); int w = r.R - r.L, h = r.B - r.T; if (w < 10 || h < 10) return "no window";
    using (var map = new Bitmap(w, h)) { using (var g = Graphics.FromImage(map)) { var dc = g.GetHdc(); PrintWindow(window, dc, 2); g.ReleaseHdc(dc); } map.Save(path, System.Drawing.Imaging.ImageFormat.Png); }
    return w + "x" + h;
  }
}
'@
[void][ReaderWindows]::SetProcessDPIAware()

function Invoke-Member($object, [string]$name, $arguments) {
  [System.__ComObject].InvokeMember($name, [Reflection.BindingFlags]::InvokeMethod, $null, $object, $arguments)
}
function Get-Member2($object, [string]$name) {
  [System.__ComObject].InvokeMember($name, [Reflection.BindingFlags]::GetProperty, $null, $object, $null)
}
function Set-Member2($object, [string]$name, $value) {
  [void][System.__ComObject].InvokeMember($name, [Reflection.BindingFlags]::SetProperty, $null, $object, @($value))
}

$out = Join-Path $Folder 'desktop'
New-Item -ItemType Directory -Force $out | Out-Null
$plan = Get-Content (Join-Path $Folder 'plan.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$result = [ordered]@{}
$app = New-Object -ComObject AcroExch.App
try {
  Start-Sleep -Seconds 2
  $process = (Get-Process Acrobat | Sort-Object StartTime -Descending | Select-Object -First 1).Id
  [ReaderWindows]::Watch($process)
  $result['version'] = (Get-Process -Id $process).MainModule.FileVersionInfo.ProductVersion
  foreach ($form in $plan) {
    if ($Only -ne '' -and $form.name -ne $Only) { continue }
    $copy = Join-Path $out "$($form.name).pdf"
    if (Test-Path $copy) { Set-ItemProperty $copy IsReadOnly $false }
    Copy-Item (Join-Path $Folder "made/$($form.name).pdf") $copy -Force
    Set-ItemProperty $copy IsReadOnly $true
    $view = New-Object -ComObject AcroExch.AVDoc
    if (-not $view.Open($copy, '')) { $result[$form.name] = 'did not open'; continue }
    try {
      Start-Sleep -Seconds 2
      $main = [ReaderWindows]::Frame($process)
      [ReaderWindows]::Behind($main, 1100, 1400)
      Start-Sleep -Seconds 1
      $script = $view.GetPDDoc().GetJSObject()
      $said = [ordered]@{}
      if ($form.keys) {
        # From outside of every field, so that the first place is found with the Tab key too.
        $target = [ReaderWindows]::PageView($main)
        $said['window'] = "$target"
        for ($at = 1; $at -le $form.keys; $at++) {
          [ReaderWindows]::Key($target, 9); Start-Sleep -Milliseconds 250
          [ReaderWindows]::Letter($target, [char](48 + $at)); Start-Sleep -Milliseconds 250
        }
        [ReaderWindows]::Key($target, 9); Start-Sleep -Milliseconds 400
      }
      foreach ($one in $form.values) {
        $field = Invoke-Member $script 'getField' @($one.name)
        try { Set-Member2 $field 'value' $one.value } catch { $said["refused $($one.name)"] = $_.Exception.InnerException.Message }
      }
      Start-Sleep -Milliseconds 800
      foreach ($name in $form.names) {
        $field = Invoke-Member $script 'getField' @($name)
        if ($null -eq $field) { $said[$name] = 'no such field'; continue }
        $value = Get-Member2 $field 'value'
        $shown = ''
        try { $shown = Get-Member2 $field 'valueAsString' } catch {}
        $said[$name] = @("$value", "$shown")
      }
      $said['picture'] = [ReaderWindows]::Picture($main, (Join-Path $out "$($form.name).png"))
      $result[$form.name] = $said
    } finally {
      [void]$view.Close($true)
      # Whatever is still held here keeps Acrobat from ending by itself.
      $field = $null; $script = $null; $view = $null
      [GC]::Collect(); [GC]::WaitForPendingFinalizers()
    }
  }
} finally {
  [void]$app.CloseAllDocs(); [void]$app.Exit()
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($app)
  $app = $null; [GC]::Collect(); [GC]::WaitForPendingFinalizers()
  for ($wait = 0; $wait -lt 20 -and (Get-Process Acrobat -ErrorAction SilentlyContinue); $wait++) { Start-Sleep -Seconds 1 }
  $left = @(Get-Process Acrobat -ErrorAction SilentlyContinue)
  if ($left.Count -gt 0) { $left | Stop-Process -Force; $result['ended by force'] = $left.Count }
  $result['windows closed'] = @([ReaderWindows]::Seen)
  [IO.File]::WriteAllText((Join-Path $out 'said.json'), ($result | ConvertTo-Json -Depth 6), (New-Object Text.UTF8Encoding $false))
}
