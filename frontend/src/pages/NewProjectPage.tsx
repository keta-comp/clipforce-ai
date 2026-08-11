import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import ProjectCreator from "../components/ProjectCreator";

export default function NewProjectPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1">
        <ArrowLeft className="h-4 w-4" /> Back to dashboard
      </Link>
      <div>
        <h1 className="text-2xl font-bold">New Project</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Add a YouTube link or upload a video you own or have permission to process.
        </p>
      </div>
      <ProjectCreator />
    </div>
  );
}
