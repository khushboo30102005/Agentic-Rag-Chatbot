import { History } from "lucide-react";
import { PlannedModule } from "../../components/ui/PlannedModule";

export default function ActivityPage() {
  return (
    <PlannedModule
      title="Activity Logs"
      description="A timestamped history of changes in your workspace."
      phase="Phase 5"
      icon={History}
      sections={[
        { title: "Documents", detail: "Uploaded, processed, reprocessed and deleted." },
        { title: "Conversations", detail: "New conversations created." },
        { title: "Settings", detail: "Configuration changes and who made them." },
        { title: "Timeline", detail: "Grouped by day with relative timestamps." },
      ]}
    />
  );
}
