import { BarChart3 } from "lucide-react";
import { PlannedModule } from "../../components/ui/PlannedModule";

export default function AnalyticsPage() {
  return (
    <PlannedModule
      title="Analytics"
      description="Usage of your knowledge base and assistant, measured from real activity."
      phase="Phase 5"
      icon={BarChart3}
      sections={[
        { title: "Documents", detail: "Total documents and how many have been indexed." },
        { title: "Conversations & queries", detail: "Conversation count and query volume over time." },
        { title: "Storage", detail: "Storage used by original files and vectors." },
        { title: "AI usage", detail: "Embedding calls and LLM token consumption." },
      ]}
    />
  );
}
