import { desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Link2, Bell } from "lucide-react";
import { timeAgo } from "@/lib/utils";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const session = await requireUser("/notifications");
  const db = await getDb();
  const items = await db
    .select()
    .from(schema.notifications)
    .where(eq(schema.notifications.userId, session.user.id))
    .orderBy(desc(schema.notifications.createdAt))
    .limit(100);

  return (
    <div className="space-y-6">
      <PageHeader title="Notifications" description="Job matches, reminders, application activity and platform announcements." />
      {items.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications yet" description="Matches, reminders and updates will appear here." />
      ) : (
        <Card>
          <CardContent className="divide-y p-0">
            {items.map((n) => (
              <div key={n.id} className={`flex items-start gap-3 p-4 ${!n.readAt ? "bg-accent/30" : ""}`}>
                <div className="flex-1">
                  <p className={`text-sm ${!n.readAt ? "font-semibold" : "font-medium"}`}>{n.title}</p>
                  {n.body && <p className="text-muted-foreground mt-0.5 text-sm">{n.body}</p>}
                  <p className="text-muted-foreground mt-1 text-xs">{timeAgo(n.createdAt)}</p>
                </div>
                {n.link && (
                  <a href={n.link} className="text-primary inline-flex items-center gap-1 text-xs hover:underline">
                    Open <Link2 className="size-3" />
                  </a>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
