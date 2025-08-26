// src/app/meetings/page.tsx
import MeetingDashboard from "@/components/MeetingDashboard";
import MeetingCreator from "@/components/MeetingCreator";

export default function MeetingsPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <MeetingCreator />
        </div>
        <div>
          <MeetingDashboard />
        </div>
      </div>
    </div>
  );
}
