import { Link } from "react-router-dom";
import { Button } from "../components/ui";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-6xl font-extrabold gradient-text">404</h1>
      <p className="text-muted-foreground">This page drifted off-screen.</p>
      <Link to="/"><Button>Back home</Button></Link>
    </div>
  );
}
