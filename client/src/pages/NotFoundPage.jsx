import { Link } from "react-router";
import { Compass } from "lucide-react";
import { EmptyState } from "../components/ui/EmptyState";

export default function NotFoundPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-16 sm:px-8">
      <EmptyState icon={Compass} title="Page not found" description="The page you're looking for doesn't exist or has moved.">
        <Link
          to="/assistant"
          className="inline-flex h-9 items-center rounded-md bg-accent-600 px-3.5 text-sm font-medium text-white hover:bg-accent-700"
        >
          Back to assistant
        </Link>
      </EmptyState>
    </div>
  );
}
