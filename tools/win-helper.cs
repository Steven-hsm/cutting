using System;
using System.Runtime.InteropServices;

// Cutting 的轻量 Win32 助手：
//   win-helper.exe get         输出当前前台窗口句柄（十进制）
//   win-helper.exe set <hwnd>  将指定窗口切回前台（用于点击表情后恢复原应用焦点）
class Program
{
    [DllImport("user32.dll")]
    static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    static extern bool SetForegroundWindow(IntPtr hWnd);

    [DllImport("user32.dll")]
    static extern bool IsWindow(IntPtr hWnd);

    [DllImport("user32.dll")]
    static extern bool IsIconic(IntPtr hWnd);

    [DllImport("user32.dll")]
    static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

    [DllImport("user32.dll")]
    static extern bool BringWindowToTop(IntPtr hWnd);

    [DllImport("user32.dll")]
    static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);

    [DllImport("user32.dll")]
    static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);

    [DllImport("kernel32.dll")]
    static extern uint GetCurrentThreadId();

    static int Main(string[] args)
    {
        if (args.Length == 0) return 1;

        if (args[0] == "get")
        {
            Console.WriteLine(GetForegroundWindow().ToInt64());
            return 0;
        }

        if (args[0] == "set" && args.Length >= 2)
        {
            long value;
            if (!long.TryParse(args[1], out value)) return 1;
            IntPtr target = new IntPtr(value);
            if (target == IntPtr.Zero || !IsWindow(target)) return 2;

            if (IsIconic(target)) ShowWindow(target, 9); // SW_RESTORE

            if (GetForegroundWindow() == target)
            {
                Console.WriteLine("OK");
                return 0;
            }

            bool ok = SetForegroundWindow(target);
            if (!ok || GetForegroundWindow() != target)
            {
                // 允许当前前台线程与助手线程共享输入状态后再切换
                IntPtr foreground = GetForegroundWindow();
                uint pid;
                uint foregroundThread = foreground != IntPtr.Zero
                    ? GetWindowThreadProcessId(foreground, out pid)
                    : 0;
                uint currentThread = GetCurrentThreadId();
                if (foregroundThread != 0 && foregroundThread != currentThread)
                {
                    AttachThreadInput(currentThread, foregroundThread, true);
                    BringWindowToTop(target);
                    SetForegroundWindow(target);
                    AttachThreadInput(currentThread, foregroundThread, false);
                }
            }

            bool success = GetForegroundWindow() == target;
            Console.WriteLine(success ? "OK" : "FAIL");
            return success ? 0 : 3;
        }

        return 1;
    }
}
