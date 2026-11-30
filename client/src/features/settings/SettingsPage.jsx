import { Settings } from "lucide-react";
import { PlannedModule } from "../../components/ui/PlannedModule";

export default function SettingsPage() {
  return (
    <PlannedModule
      title="Settings"
      description="Manage your profile, AI behaviour and knowledge base configuration."
      phase="Phase 5"
      icon={Settings}
      sections={[
        { title: "Profile", detail: "Name, email, profile picture and password." },
        { title: "AI configuration", detail: "LLM provider, model, temperature and maximum response tokens." },
        { title: "Embeddings", detail: "Embedding provider, model and vector dimensions." },
        { title: "Knowledge base", detail: "Chunk size, chunk overlap, retrieval top-K and similarity threshold." },
        { title: "Account", detail: "Data management, preferences and account deletion." },
        { title: "Credentials", detail: "API keys stay on the server and are never returned to the browser." },
      ]}
    />
  );
}
