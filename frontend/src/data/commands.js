// Full command library ported from assistant.py
export const COMMANDS = [
  // ── System ───────────────────────────────────────────────
  ["/sysinfo",     "System",   "CPU, RAM, disk, network, uptime"],
  ["/battery",     "System",   "Battery level and status"],
  ["/processes",   "System",   "Top 25 processes by memory"],
  ["/screenshot",  "System",   "Capture screen → Desktop"],
  ["/network",     "System",   "Full network adapter info"],
  ["/ping <host>", "System",   "Ping host (default 8.8.8.8)"],
  ["/lock",        "System",   "Lock screen"],
  ["/sleep",       "System",   "Sleep PC"],
  ["/restart",     "System",   "Restart immediately"],
  ["/shutdown",    "System",   "Shut down immediately"],
  ["/recycle",     "System",   "Empty Recycle Bin"],
  ["/cleanup",     "System",   "Open Disk Cleanup"],
  ["/mute",        "System",   "Toggle mute"],
  ["/vol <0-100>", "System",   "Set volume"],
  ["/apps",        "System",   "List installed programs"],
  ["/clipboard",   "System",   "Read clipboard"],
  ["/checklibs",   "System",   "Check installed Python libraries"],
  ["/scan",        "System",   "Scan network — show all devices"],
  ["/kill <exe>",  "System",   "Kill process by name"],

  // ── Folders ──────────────────────────────────────────────
  ["/desktop",     "Folders",  "Open Desktop"],
  ["/downloads",   "Folders",  "Open Downloads"],
  ["/documents",   "Folders",  "Open Documents"],
  ["/pictures",    "Folders",  "Open Pictures"],
  ["/explorer",    "Folders",  "Open File Explorer at Home"],

  // ── Apps ─────────────────────────────────────────────────
  ["/notepad",     "Apps",     "Open Notepad"],
  ["/calc",        "Apps",     "Open Calculator"],
  ["/paint",       "Apps",     "Open MS Paint"],
  ["/wordpad",     "Apps",     "Open WordPad"],
  ["/cmd",         "Apps",     "Open Command Prompt"],
  ["/powershell",  "Apps",     "Open PowerShell"],
  ["/taskmgr",     "Apps",     "Task Manager"],
  ["/regedit",     "Apps",     "Registry Editor"],
  ["/devmgr",      "Apps",     "Device Manager"],
  ["/diskmgmt",    "Apps",     "Disk Management"],
  ["/services",    "Apps",     "Services"],
  ["/msconfig",    "Apps",     "System Configuration"],
  ["/control",     "Apps",     "Control Panel"],
  ["/eventvwr",    "Apps",     "Event Viewer"],
  ["/whatsapp",    "Apps",     "Open WhatsApp desktop"],

  // ── Settings ─────────────────────────────────────────────
  ["/updates",     "Settings", "Windows Update"],
  ["/wifi",        "Settings", "Wi-Fi settings"],
  ["/bluetooth",   "Settings", "Bluetooth settings"],
  ["/display",     "Settings", "Display settings"],
  ["/sound",       "Settings", "Sound settings"],
  ["/privacy",     "Settings", "Privacy settings"],
  ["/storage",     "Settings", "Storage sense"],
  ["/power",       "Settings", "Power & sleep"],
  ["/accounts",    "Settings", "Accounts settings"],
  ["/language",    "Settings", "Region & language"],
  ["/startup",     "Settings", "Startup apps"],
  ["/taskbar",     "Settings", "Taskbar settings"],
  ["/themes",      "Settings", "Themes"],
  ["/background",  "Settings", "Background/wallpaper"],
  ["/defender",    "Settings", "Windows Defender"],
  ["/firewall",    "Settings", "Firewall"],
  ["/mouse",       "Settings", "Mouse settings"],
  ["/printers",    "Settings", "Printers"],
  ["/datetime",    "Settings", "Date & time"],
  ["/troubleshoot","Settings", "Troubleshoot"],
  ["/about",       "Settings", "About PC"],

  // ── Files ────────────────────────────────────────────────
  ['/open <target>',         "Files", "Open app / file / URL / setting"],
  ['/copy "src" "dst"',      "Files", "Copy file or folder"],
  ['/move "src" "dst"',      "Files", "Move file or folder"],
  ['/del "path"',            "Files", "Delete file or folder"],
  ['/mkdir "path"',          "Files", "Create folder"],
  ['/ls "path"',             "Files", "List folder contents"],
  ['/find "folder" pattern', "Files", "Search files by pattern"],
  ['/zip "folder" "out"',    "Files", "Zip a folder"],
  ['/unzip "zip" "dest"',    "Files", "Unzip archive"],

  // ── Code ─────────────────────────────────────────────────
  ["/run <cmd>",   "Code",     "Run CMD command"],
  ["/ps <script>", "Code",     "Run PowerShell"],
  ["/py <code>",   "Code",     "Run Python inline"],

  // ── Comms ────────────────────────────────────────────────
  ["/email to|subject|body", "Comm",  "Open compose in Gmail/Outlook"],
  ["/wa <name> <msg>",       "Comm",  "Send WhatsApp to contact"],
  ["/contacts",              "Comm",  "List all contacts"],
  ["/contact-add name phone","Comm",  "Add new contact"],
  ["/contact-remove name",   "Comm",  "Remove contact"],
  ["/contact-find name",     "Comm",  "Look up contact"],

  // ── Excel ────────────────────────────────────────────────
  ['/excel-sheets "path"',                       "Excel", "List sheets in file"],
  ['/excel-add-sheet "path" name',               "Excel", "Add sheet"],
  ['/excel-rename-sheet "path" old new',         "Excel", "Rename sheet"],
  ['/excel-delete-sheet "path" name',            "Excel", "Delete sheet"],
  ['/excel-write "path" sheet cell value',       "Excel", "Write value to cell"],
  ['/excel-read "path" sheet range',             "Excel", "Read range"],
  ['/excel-create "path" sheets...',             "Excel", "Create workbook"],

  // ── Word ─────────────────────────────────────────────────
  ['/word-read "path"',                "Word", "Read document"],
  ['/word-append "path" text',         "Word", "Append paragraph"],
  ['/word-create "path" title body',   "Word", "Create document"],

  // ── GUI ──────────────────────────────────────────────────
  ["/hotkey ctrl+s",           "GUI", "Send hotkey combo"],
  ["/type text",               "GUI", "Type text at cursor"],
  ["/click x y",               "GUI", "Click at coordinates"],
  ["/scroll down 3",           "GUI", "Scroll wheel"],
  ["/focus <title>",           "GUI", "Focus window by title"],
  ["/windows",                 "GUI", "List open windows"],
];

export const CATEGORIES = [
  "All", "System", "Folders", "Apps", "Settings", "Files", "Code", "Comm", "Excel", "Word", "GUI",
];
