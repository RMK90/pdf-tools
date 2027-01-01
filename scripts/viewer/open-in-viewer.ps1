<#
  Opens what the editor has saved in Acrobat, and says what it made of each file (docs/tools/edit-pdf.md, "In another viewer").
  A test tool for a computer that has Acrobat, like scripts/word/open-in-word.ps1. Nothing of the product uses it, and CI
  never runs it.

    node scripts/viewer/files.ts --out=<folder>
    powershell -File scripts/viewer/open-in-viewer.ps1 -Folder <folder> [-Match <part of a name>]

  By the owner's rule: copies with the read-only mark, nothing saved, no setting and no account changed, nothing that needs
  the network, closed afterwards. It refuses to start while Acrobat is open, so it can never close somebody's work. A
  window that Acrobat puts up is written down and closed unread, never accepted.

  Writes <folder>/seen/said.json and a picture of every page. For each file:
    opened, windows   whether it opened, and what Acrobat put up meanwhile
    changed           whether Acrobat had to mend it: then it wants to save a file that nobody has touched
    marks             each mark with its kind, whether a click chooses it, and whether its colour and its place can be changed
    fields, words     the fields with their answers, and the words of each page as Acrobat reads them
#>
param([Parameter(Mandatory)][string]$Folder, [string]$Match = '')
$ErrorActionPreference = 'Stop'
if (Get-Process Acrobat, AcroRd32 -ErrorAction SilentlyContinue) { throw 'Acrobat is open. This script starts and ends its own.' }

Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System; using System.Collections.Generic; using System.Drawing; using System.Runtime.InteropServices; using System.Text; using System.Threading;
public static class ViewerWindows {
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
      /* Its "Cancel". The question for a password does not listen to being closed. */
      PostMessage(window, 0x0111, new IntPtr(2), IntPtr.Zero);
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
  [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr window, out Rect rect);
  public static int[] Size(IntPtr window) { Rect r; GetClientRect(window, out r); return new[] { r.R, r.B }; }
  public static void Click(IntPtr window, int x, int y) {
    var at = new IntPtr((y << 16) | (x & 0xFFFF));
    PostMessage(window, 0x0200, IntPtr.Zero, at); PostMessage(window, 0x0201, new IntPtr(1), at); PostMessage(window, 0x0202, IntPtr.Zero, at);
  }
  public static string[] Take() { lock (Seen) { var all = Seen.ToArray(); Seen.Clear(); return all; } }
  public static string Picture(IntPtr window, string path) {
    Rect r; GetWindowRect(window, out r); int w = r.R - r.L, h = r.B - r.T; if (w < 10 || h < 10) return "no window";
    using (var map = new Bitmap(w, h)) { using (var g = Graphics.FromImage(map)) { var dc = g.GetHdc(); PrintWindow(window, dc, 2); g.ReleaseHdc(dc); } map.Save(path, System.Drawing.Imaging.ImageFormat.Png); }
    return w + "x" + h;
  }
}
'@
[void][ViewerWindows]::SetProcessDPIAware()

$flags = [Reflection.BindingFlags]
function Invoke-Of($object, [string]$name, $arguments = @()) { [System.__ComObject].InvokeMember($name, $flags::InvokeMethod, $null, $object, $arguments) }
function Get-Of($object, [string]$name) { [System.__ComObject].InvokeMember($name, $flags::GetProperty, $null, $object, $null) }
function Set-Of($object, [string]$name, $value) { [void][System.__ComObject].InvokeMember($name, $flags::SetProperty, $null, $object, @(, $value)) }

# Clicks on a mark, as people do: on its middle, or on its edge where it is hollow. Says whether it is chosen then.
# Never on a page with a link or an address in its text: a click on one asks for the network.
function Test-Chosen($script, $shown, $main, [int]$page, $box, [string]$words) {
  $links = @(Invoke-Of $script 'getLinks' @($page, (Invoke-Of $script 'getPageBox' @('Crop', $page))) | Where-Object { $null -ne $_ })
  if ($links.Count -gt 0 -or $words -match 'https?:|www') { return 'not tried, there are links' }
  if ([int](Invoke-Of $script 'getPageRotation' @($page)) -ne 0) { return 'not tried, the page is turned' }
  [void]$shown.GoTo($page); [void]$shown.ZoomTo(1, 100); Start-Sleep -Milliseconds 500
  $pane = [ViewerWindows]::PageView($main)
  $point = New-Object -ComObject AcroExch.Point
  # Device points count from the corner of the page, and the page stands in the middle of the pane.
  $sheet = $shown.GetPage().GetSize()
  $point.X = [int]$sheet.x; $point.Y = 0
  $far = $shown.PointToDevice($point)
  $room = [ViewerWindows]::Size($pane)
  $left = [int](($room[0] - $far.X) / 2); $top = [int](($room[1] - $far.Y) / 2)
  foreach ($share in @(0.5, 0.5), @(0.01, 0.5), @(0.5, 0.01), @(0.25, 0.25), @(0.25, 0.75)) {
    $point.X = [int]($box[0] + ($box[2] - $box[0]) * $share[0]); $point.Y = [int]($box[1] + ($box[3] - $box[1]) * $share[1])
    $there = $shown.PointToDevice($point)
    [ViewerWindows]::Click($pane, $left + $there.X, $top + $there.Y)
    Start-Sleep -Milliseconds 500
    $chosen = $null
    try { $chosen = Get-Of $script 'selectedAnnots' } catch {}
    foreach ($one in @($chosen | Where-Object { $null -ne $_ })) {
      $its = @(Get-Of $one 'rect')
      if ([Math]::Abs($its[0] - $box[0]) -lt 1 -and [Math]::Abs($its[1] - $box[1]) -lt 1) { return $true }
    }
  }
  return $false
}

$seen = Join-Path $Folder 'seen'
[void](New-Item -ItemType Directory -Force $seen)
$files = @(Get-ChildItem -LiteralPath $Folder -Filter *.pdf | Where-Object { $_.Name -like "*$Match*" } | Sort-Object Name)
if ($files.Count -eq 0) { throw 'No .pdf there.' }
$result = [ordered]@{}
$app = New-Object -ComObject AcroExch.App
try {
  Start-Sleep -Seconds 2
  $process = (Get-Process Acrobat | Sort-Object StartTime -Descending | Select-Object -First 1).Id
  [ViewerWindows]::Watch($process)
  $result['version'] = (Get-Process -Id $process).MainModule.FileVersionInfo.ProductVersion
  foreach ($file in $files) {
    $copy = Join-Path $seen $file.Name
    if (Test-Path $copy) { Set-ItemProperty $copy IsReadOnly $false }
    Copy-Item -LiteralPath $file.FullName $copy -Force
    Set-ItemProperty $copy IsReadOnly $true
    $said = [ordered]@{ opened = $false }
    $view = New-Object -ComObject AcroExch.AVDoc
    try {
      $said.opened = [bool]$view.Open($copy, '')
      if (-not $said.opened) { continue }
      Start-Sleep -Seconds 2
      $main = [ViewerWindows]::Frame($process)
      [ViewerWindows]::Behind($main, 1800, 1400)
      Start-Sleep -Seconds 1
      $script = $view.GetPDDoc().GetJSObject()
      $said.changed = [bool](Get-Of $script 'dirty')
      $pages = [int](Get-Of $script 'numPages')
      $said.pages = $pages
      $shown = $view.GetAVPageView()
      $said.words = @(for ($page = 0; $page -lt $pages; $page++) {
        $count = [int](Invoke-Of $script 'getPageNumWords' @($page))
        (@(for ($at = 0; $at -lt [Math]::Min($count, 400); $at++) { Invoke-Of $script 'getPageNthWord' @($page, $at, $false) }) -join '').Trim()
      })
      for ($page = 0; $page -lt [Math]::Min($pages, 8); $page++) {
        [void]$shown.GoTo($page); [void]$shown.ZoomTo(1, 100); Start-Sleep -Milliseconds 900
        [void][ViewerWindows]::Picture($main, (Join-Path $seen "$($file.BaseName)-$($page + 1).png"))
      }
      $count = [int](Get-Of $script 'numFields')
      $said.fields = @(for ($at = 0; $at -lt $count; $at++) {
        $name = Invoke-Of $script 'getNthFieldName' @($at)
        $field = Invoke-Of $script 'getField' @($name)
        "$name = $(Get-Of $field 'value')"
      })
      $said.marks = @(for ($page = 0; $page -lt $pages; $page++) {
        $marks = $null
        try { $marks = Invoke-Of $script 'getAnnots' @($page) } catch {}
        foreach ($mark in @($marks | Where-Object { $null -ne $_ })) {
          $one = [ordered]@{ page = $page + 1; kind = "$(Get-Of $mark 'type')"; says = "$(Get-Of $mark 'contents')"; author = "$(Get-Of $mark 'author')" }
          $box = @(Get-Of $mark 'rect')
          $one.box = @($box | ForEach-Object { [Math]::Round($_, 1) })
          $one.chosen = Test-Chosen $script $shown $main $page $box @($said.words)[$page]
          foreach ($locked in 'lock', 'readOnly') { try { $one[$locked] = [bool](Get-Of $mark $locked) } catch {} }
          try {
            Set-Of $mark 'strokeColor' ([object[]]@('RGB', 0.0, 0.5, 0.0))
            $one.colour = (@(Get-Of $mark 'strokeColor') -join ' ')
          } catch { $one.colour = "refused: $($_.Exception.InnerException.Message)" }
          try {
            Set-Of $mark 'rect' ([object[]]@(($box[0] + 10), ($box[1] + 10), ($box[2] + 10), ($box[3] + 10)))
            $one.moved = [Math]::Abs(@(Get-Of $mark 'rect')[0] - $box[0] - 10) -lt 2
          } catch { $one.moved = "refused: $($_.Exception.InnerException.Message)" }
          $one
        }
      })
      # What Acrobat makes of its own change, which shows that it can draw the marks anew.
      if (@($said.marks).Count -gt 0) {
        [void]$shown.GoTo([int]@($said.marks)[0].page - 1); Start-Sleep -Milliseconds 900
        [void][ViewerWindows]::Picture($main, (Join-Path $seen "$($file.BaseName)-changed.png"))
      }
    } catch { $said.error = "$($_.Exception.Message) $($_.Exception.InnerException.Message)" } finally {
      $said.windows = @([ViewerWindows]::Take() | Select-Object -Unique)
      $result[$file.BaseName] = $said
      # True: without asking, and without saving.
      if ($said.opened) { [void]$view.Close($true) }
      $field = $null; $mark = $null; $marks = $null; $script = $null; $shown = $null; $view = $null
      [GC]::Collect(); [GC]::WaitForPendingFinalizers()
    }
  }
} finally {
  [void]$app.CloseAllDocs(); [void]$app.Exit()
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($app)
  $app = $null; [GC]::Collect(); [GC]::WaitForPendingFinalizers()
  for ($wait = 0; $wait -lt 20 -and (Get-Process -Id $process -ErrorAction SilentlyContinue); $wait++) { Start-Sleep -Seconds 1 }
  $left = @(Get-Process -Id $process -ErrorAction SilentlyContinue)
  if ($left.Count -gt 0) { $left | Stop-Process -Force; $result['ended by force'] = $left.Count }
  [IO.File]::WriteAllText((Join-Path $seen 'said.json'), ($result | ConvertTo-Json -Depth 6), (New-Object Text.UTF8Encoding $false))
}
