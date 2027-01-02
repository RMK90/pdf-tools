# What the scripts for Acrobat share: its windows, kept behind all others, and what it puts up, written down and cancelled.
# Used with a dot: . (Join-Path $PSScriptRoot 'viewer-windows.ps1')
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
  /* While true, what Acrobat puts up stays, for a picture of it. It is cancelled afterwards like all others. */
  public static volatile bool Waits;
  static Timer timer; static uint own; static int busy;
  static string Text(IntPtr w) { var s = new StringBuilder(1000); GetWindowText(w, s, 1000); return s.ToString(); }
  static string Kind(IntPtr w) { var s = new StringBuilder(300); GetClassName(w, s, 300); return s.ToString(); }
  public static void Watch(int process) { own = (uint)process; timer = new Timer(_ => Look(), null, 300, 400); }
  static void Look() {
    if (Waits || Interlocked.Exchange(ref busy, 1) == 1) return;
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
  [DllImport("user32.dll")] static extern bool ScreenToClient(IntPtr window, ref Spot spot);
  [DllImport("user32.dll")] static extern IntPtr ChildWindowFromPointEx(IntPtr window, Spot spot, uint flags);
  public struct Spot { public int X, Y; }
  /* The innermost part of a window at a place of its picture, and that place in it. Others may lie in front of it. */
  static IntPtr At(IntPtr main, int x, int y, out int ownX, out int ownY) {
    Rect r; GetWindowRect(main, out r); var screen = new Spot { X = r.L + x, Y = r.T + y };
    for (IntPtr window = main; ;) {
      var own = screen; ScreenToClient(window, ref own); ownX = own.X; ownY = own.Y;
      var child = ChildWindowFromPointEx(window, own, 1);
      if (child == IntPtr.Zero || child == window) return window;
      window = child;
    }
  }
  public static string ClickAt(IntPtr main, int x, int y) {
    int ownX, ownY; var window = At(main, x, y, out ownX, out ownY); Click(window, ownX, ownY); return Kind(window) + " " + Text(window);
  }
  /* Escape, and then its closing cross: both are its "Cancel". */
  public static void Cancel(IntPtr window) { Key(window, 0x1B); Thread.Sleep(500); PostMessage(window, 0x0010, IntPtr.Zero, IntPtr.Zero); }
  /* The question that is open, if there is one. */
  public static IntPtr Question() {
    IntPtr found = IntPtr.Zero;
    EnumWindows((window, data) => { uint p; GetWindowThreadProcessId(window, out p);
      if (p == own && IsWindowVisible(window) && (Kind(window) == "#32770" || Kind(window) == "AVL_AVDialog")) found = window; return true; }, IntPtr.Zero);
    return found;
  }
  public static string[] Take() { lock (Seen) { var all = Seen.ToArray(); Seen.Clear(); return all; } }
  public static string Picture(IntPtr window, string path) { return Picture(window, path, 0); }
  /* Without the unseen edge that Windows puts round a window, on all sides but the top. */
  public static string Picture(IntPtr window, string path, int edge) {
    Rect r; GetWindowRect(window, out r); int w = r.R - r.L, h = r.B - r.T; if (w < 10 || h < 10) return "no window";
    using (var map = new Bitmap(w, h)) { using (var g = Graphics.FromImage(map)) { var dc = g.GetHdc(); PrintWindow(window, dc, 2); g.ReleaseHdc(dc); } using (var own = map.Clone(new Rectangle(edge, 0, w - 2 * edge, h - edge), map.PixelFormat)) own.Save(path, System.Drawing.Imaging.ImageFormat.Png); }
    return w + "x" + h;
  }
}
'@
[void][ViewerWindows]::SetProcessDPIAware()

$flags = [Reflection.BindingFlags]
function Invoke-Of($object, [string]$name, $arguments = @()) { [System.__ComObject].InvokeMember($name, $flags::InvokeMethod, $null, $object, $arguments) }
function Get-Of($object, [string]$name) { [System.__ComObject].InvokeMember($name, $flags::GetProperty, $null, $object, $null) }
function Set-Of($object, [string]$name, $value) { [void][System.__ComObject].InvokeMember($name, $flags::SetProperty, $null, $object, @(, $value)) }
