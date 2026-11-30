import { MessageSquareText, Library, Settings, BarChart3, History } from "lucide-react";

export const navigation = [
  { to: "/assistant", label: "AI Assistant", icon: MessageSquareText },
  { to: "/knowledge-base", label: "Knowledge Base", icon: Library },
  { to: "/settings", label: "Settings", icon: Settings },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/activity", label: "Activity Logs", icon: History },
];
